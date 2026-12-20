<?php
/**
 * GET api/courses.php  -> list of courses (JSON)
 * Optional filters: q, category (slug), level, price (free|paid), ids (comma separated slugs)
 */
require __DIR__ . '/../config/database.php';

$sql = "SELECT c.slug AS id, c.title, cat.slug AS category, cat.name AS categoryName,
               c.short_desc AS `desc`, i.name AS instructor, c.rating, c.hours, c.level, c.price,
               c.image_url AS image
        FROM courses c
        JOIN categories cat ON cat.id = c.category_id
        JOIN instructors i  ON i.id = c.instructor_id
        WHERE 1 = 1";
$params = [];

// Search text (title, description, instructor, category)
$q = trim($_GET['q'] ?? '');
if ($q !== '') {
    $like = '%' . addcslashes($q, '%_\\') . '%';
    $sql .= " AND (c.title LIKE :q1 OR c.short_desc LIKE :q2 OR i.name LIKE :q3 OR cat.name LIKE :q4)";
    $params[':q1'] = $params[':q2'] = $params[':q3'] = $params[':q4'] = $like;
}

// Category
$category = $_GET['category'] ?? 'all';
if ($category !== 'all' && $category !== '') {
    $sql .= " AND cat.slug = :category";
    $params[':category'] = $category;
}

// Level (only allow known values)
$level = $_GET['level'] ?? 'all';
if (in_array($level, ['Beginner', 'Intermediate', 'Advanced'], true)) {
    $sql .= " AND c.level = :level";
    $params[':level'] = $level;
}

// Price
$price = $_GET['price'] ?? 'all';
if ($price === 'free') { $sql .= " AND c.price = 0"; }
if ($price === 'paid') { $sql .= " AND c.price > 0"; }

// Specific courses (used by the homepage)
$ids = [];
if (!empty($_GET['ids'])) {
    $ids = array_slice(array_filter(explode(',', $_GET['ids'])), 0, 20);
    $marks = [];
    foreach ($ids as $n => $slug) {
        $marks[] = ':id' . $n;
        $params[':id' . $n] = $slug;
    }
    if ($marks) { $sql .= " AND c.slug IN (" . implode(',', $marks) . ")"; }
}

$sql .= " ORDER BY cat.id, c.id";
$stmt = db()->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

// Keep the order requested in ?ids=
if ($ids) {
    usort($rows, function ($a, $b) use ($ids) {
        return array_search($a['id'], $ids) <=> array_search($b['id'], $ids);
    });
}

// MySQL returns numbers as text, so convert them (JavaScript compares price === 0)
foreach ($rows as &$r) {
    $r['rating'] = (float) $r['rating'];
    $r['hours']  = (int) $r['hours'];
    $r['price']  = (int) round($r['price']);
}
unset($r);

json_out(['count' => count($rows), 'courses' => $rows]);

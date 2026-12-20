// CERTIFICATE.JS - Shows and verifies a certificate (api/certificate.php). Public: anyone with the code can verify it.
var certRoot = document.getElementById("certRoot");

if (certRoot) {
    var certCode = (new URLSearchParams(window.location.search).get("code") || "").trim();

    function verifyForm(message) {
        certRoot.innerHTML =
            '<div class="verify-box"><h2>Verify a Certificate</h2><p>Enter the certificate ID (example: CE-1A2B3C4D5E).</p>' +
            (message ? '<p class="verify-error">' + esc(message) + '</p>' : "") +
            '<div class="verify-row"><input type="text" id="verifyInput" placeholder="CE-XXXXXXXXXX" maxlength="13">' +
            '<button type="button" class="btn btn-primary" id="verifyBtn">Verify</button></div></div>';
        var go = function () {
            var v = document.getElementById("verifyInput").value.trim();
            if (v) { window.location.href = "certificate.html?code=" + encodeURIComponent(v); }
        };
        document.getElementById("verifyBtn").addEventListener("click", go);
        document.getElementById("verifyInput").addEventListener("keydown", function (e) { if (e.key === "Enter") { go(); } });
    }

    if (!certCode) {
        verifyForm("");
    } else {
        getJSON(API_BASE + "certificate.php?code=" + encodeURIComponent(certCode)).then(function (result) {
            if (!result.data.certificate) { verifyForm(result.data.error || "Certificate not found."); return; }
            var c = result.data.certificate;
            certRoot.innerHTML =
                '<p class="verified-badge">&#10003; Certificate verified against CourseEra records</p>' +
                '<div class="academy-certificate"><div class="academy-inner"><div class="academy-top"><div class="academy-logo">CE</div><div><strong>CourseEra</strong><span>LEARNING ACADEMY</span></div><div class="academy-ribbon">CERTIFIED</div></div>' +
                    '<p class="academy-kicker">RECOGNITION OF ACHIEVEMENT</p><h1>Certificate of Completion</h1>' +
                    '<p class="academy-intro">Presented to</p><h2 class="academy-name">' + esc(c.studentName) + '</h2>' +
                    '<p class="academy-intro">for successfully passing the final assessment in</p><h3 class="academy-course">' + esc(c.courseTitle) + '</h3>' +
                    '<p class="academy-meta">' + esc(c.categoryName) + ' &nbsp;·&nbsp; ' + Number(c.hours) + ' course hours &nbsp;·&nbsp; Assessment: ' + Number(c.score_percent) + '%</p>' +
                    '<div class="academy-bottom"><div class="academy-sign"><strong>'+esc(c.issuedDate)+'</strong><span>DATE ISSUED</span></div><div class="academy-seal"><span>✦</span><strong>CE</strong><small>ACHIEVEMENT</small></div><div class="academy-sign"><strong>'+esc(c.instructor)+'</strong><span>COURSE INSTRUCTOR</span></div><div class="academy-qr"><canvas id="certQR" aria-label="QR code for certificate verification"></canvas><small>SCAN TO VERIFY</small></div></div>' +
                    '<footer class="academy-footer"><span>Certificate ID: <strong>'+esc(c.code)+'</strong></span><span>CourseEra university project · not an accredited qualification</span></footer>' +
                '</div></div><p class="cert-verification-note">Verify this certificate using its ID or QR code. If hosted on localhost, another device needs access to the same server address.</p>' +
                '<div class="cert-actions"><button type="button" class="btn btn-primary" id="printCert">Print / Save as PDF</button> ' +
                '<a href="certificate.html" class="btn btn-outline">Verify another</a> ' +
                '<a href="my-learning.html" class="btn btn-outline">My Learning</a></div>';
            try {
                var verifyURL = new URL("certificate.html?code="+encodeURIComponent(c.code),window.location.href).href;
                var qr = new window.CourseEraQRCode(-1,window.CourseEraQRError.M);
                qr.addData(verifyURL);qr.make();
                var canvas=document.getElementById("certQR"),count=qr.getModuleCount(),scale=4,pad=4;
                canvas.width=canvas.height=(count+2*pad)*scale;
                var ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#13273e";
                for(var y=0;y<count;y++)for(var x=0;x<count;x++)if(qr.isDark(y,x))ctx.fillRect((x+pad)*scale,(y+pad)*scale,scale,scale);
            } catch(e){document.getElementById("certQR").parentNode.textContent="Verify with certificate ID";}
            document.getElementById("printCert").addEventListener("click", function () { window.print(); });
        }).catch(function () { certRoot.innerHTML = dbErrorHTML(); });
    }
}

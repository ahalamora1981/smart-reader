const { chromium } = require('C:/Users/Jun/AppData/Roaming/npm/node_modules/playwright');
const fs = require('fs');
(async () => {
  const dir = 'D:/dev/2026/smart-reader/.fixtures';
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const sections = [
    ['Abstract', 'We present a compact direct time-of-flight sensor in which every pixel combines a SPAD with in-pixel timing circuitry, achieving sub-centimetre depth resolution at video rate. The architecture removes the need for an external timing rack and enables dense arrays on standard CMOS.'],
    ['1 Introduction', 'Direct time-of-flight imaging relies on SPAD detectors that resolve photon arrival times at picosecond resolution. Each pixel is paired with TCSPC electronics, so that the histogram of arrival times can be accumulated on chip rather than in an external rack. Two non-idealities dominate at high count rates: afterpulsing, which inflates the measured lifetime, and pile-up, which biases the histogram toward early photons.'],
    ['2 Method', 'The sensor is fabricated in a 180 nm CMOS process. Each of the 64 by 64 pixels contains a 10 um SPAD biased above breakdown, a passive quench resistor, and a 12-bit time-to-digital converter with 50 ps bins. Photon detection efficiency peaks at 12 percent near 650 nm. Dark count rate is 40 Hz per pixel at room temperature, and jitter is 180 ps FWHM. A calibration pass at start-up estimates the per-pixel offset from a reference target at 1 m.'],
    ['3 Results', 'At 30 frames per second the sensor resolves targets between 0.5 m and 12 m with a median depth error of 6 mm. The measured histogram shows a clean peak with negligible afterpulsing after 20 ns of hold-off. Fill factor remains the main limitation: timing electronics occupy 70 percent of the pixel area. Three-dimensional stacking would allow the conversion layer to sit beneath the SPAD layer.'],
    ['4 Discussion', 'We expect that scaling to 256 by 256 pixels, together with on-chip histogramming, will make this architecture suitable for automotive lidar. Remaining work includes temperature compensation of the breakdown voltage and a per-pixel dead-time calibration that survives process variation.'],
  ];
  const pagesHtml = [];
  for (let pageNo = 1; pageNo <= 24; pageNo += 1) {
    const section = sections[(pageNo - 1) % sections.length];
    pagesHtml.push('<section class="page"><header>Journal of Single-Photon Imaging &middot; vol. 12</header><h1>' + (pageNo === 1 ? 'Single-photon 3D imaging with a SPAD array' : section[0]) + '</h1>' + (pageNo === 1 ? '<div class="byline">A. Researcher, B. Colleague — Institute of Optics</div>' : '') + '<h2>' + section[0] + '</h2><p>' + section[1] + '</p><p>' + section[1].split('. ').reverse().join('. ') + '</p><div class="fig">Fig. ' + pageNo + ' — measurement setup and timing chain for the ' + pageNo + 'th acquisition batch.</div><footer>' + pageNo + '</footer></section>');
  }
  const style = '* { box-sizing: border-box; } body { margin: 0; font-family: Georgia, serif; font-size: 10.5pt; line-height: 1.75; color: #14110e; } .page { page-break-after: always; padding: 0; } section:last-child { page-break-after: auto; } header { font-family: Helvetica, Arial, sans-serif; font-size: 7.5pt; letter-spacing: .14em; text-transform: uppercase; color: #777; border-bottom: .5pt solid #ddd; padding-bottom: 4pt; margin-bottom: 14pt; } h1 { font-size: 18pt; line-height: 1.25; margin: 0 0 8pt; } h2 { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; letter-spacing: .1em; text-transform: uppercase; margin: 14pt 0 6pt; } p { margin: 0 0 8pt; text-align: justify; } .byline { font-family: Helvetica, Arial, sans-serif; font-size: 8pt; color: #555; margin-bottom: 12pt; } .fig { border: .5pt solid #ddd; padding: 8pt; font-family: Helvetica, Arial, sans-serif; font-size: 7.5pt; color: #666; margin: 10pt 0; } footer { font-family: Helvetica, Arial, sans-serif; font-size: 8pt; color: #999; text-align: center; margin-top: 18pt; }';
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"><title>Long reader fixture</title><style>' + style + '</style></head><body>' + pagesHtml.join('') + '</body></html>');
  await page.pdf({ path: dir + '/long-paper.pdf', format: 'A4', printBackground: true, margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' } });
  await browser.close();
  console.log('long fixture ready');
})();

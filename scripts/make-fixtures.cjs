const { chromium } = require('C:/Users/Jun/AppData/Roaming/npm/node_modules/playwright');
const fs = require('fs');
(async () => {
  const dir = 'D:/dev/2026/smart-reader/.fixtures';
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const style = '\n    body { font-family: Georgia, serif; font-size: 10.5pt; line-height: 1.7; color: #111; margin: 0; }\n    h1 { font-family: Georgia, serif; font-size: 19pt; line-height: 1.2; margin: 0 0 6pt; }\n    .byline { font-family: Helvetica, Arial, sans-serif; font-size: 8pt; color: #555; margin-bottom: 14pt; }\n    h2 { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; letter-spacing: .12em; text-transform: uppercase; margin: 16pt 0 6pt; color: #333; }\n    p { margin: 0 0 8pt; text-align: justify; }\n    .fig { border: 1px solid #ddd; padding: 10pt; font-family: Helvetica, Arial, sans-serif; font-size: 8pt; color: #555; margin: 10pt 0; }\n  ';
  const body = [
    '<h1>Single-photon 3D imaging with a SPAD array</h1>',
    '<div class="byline">A. Researcher, B. Colleague — Institute of Optics</div>',
    '<h2>Abstract</h2>',
    '<p>We present a compact direct time-of-flight sensor in which every pixel combines a SPAD with in-pixel timing circuitry, achieving sub-centimetre depth resolution at video rate. The architecture removes the need for an external timing rack and enables dense arrays on standard CMOS.</p>',
    '<h2>1 Introduction</h2>',
    '<p>Direct time-of-flight imaging relies on SPAD detectors that resolve photon arrival times at picosecond resolution. Each pixel is paired with TCSPC electronics, so that the histogram of arrival times can be accumulated on chip rather than in an external rack.</p>',
    '<p>Two non-idealities dominate at high count rates: afterpulsing, which inflates the measured lifetime, and pile-up, which biases the histogram toward early photons. Both must be corrected before depth is estimated.</p>',
    '<div class="fig">Fig. 1 — block diagram of a single pixel: SPAD, quenching circuit, and time-to-digital converter.</div>',
    '<h2>2 Method</h2>',
    '<p>The sensor is fabricated in a 180 nm CMOS process. Each of the 64 by 64 pixels contains a 10 um SPAD biased above breakdown, a passive quench resistor, and a 12-bit time-to-digital converter with 50 ps bins.</p>',
    '<p>Photon detection efficiency (PDE) peaks at 12 % near 650 nm. Dark count rate is 40 Hz per pixel at room temperature, and jitter is 180 ps FWHM.</p>',
    '<h2>3 Results</h2>',
    '<p>At 30 frames per second the sensor resolves targets between 0.5 m and 12 m with a median depth error of 6 mm. The measured histogram shows a clean peak with negligible afterpulsing after 20 ns of hold-off.</p>',
    '<div class="fig">Fig. 2 — depth error versus photon flux, with and without pile-up correction.</div>',
    '<h2>4 Discussion</h2>',
    '<p>Fill factor remains the main limitation: timing electronics occupy 70 % of the pixel area. Three-dimensional stacking would allow the conversion layer to sit beneath the SPAD layer, recovering most of the lost area.</p>',
    '<p>We expect that scaling to 256 by 256 pixels, together with on-chip histogramming, will make this architecture suitable for automotive lidar.</p>',
    '<h2>References</h2>',
    '<p>[1] Niclass, C. et al. A 128x128 single-photon image sensor. IEEE JSSC, 2008.</p>',
    '<p>[2] Becker, W. Advanced Time-Correlated Single Photon Counting Applications. Springer, 2015.</p>',
  ].join('');
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"><title>Single-photon 3D imaging with a SPAD array</title><style>' + style + '</style></head><body>' + body + '</body></html>');
  await page.pdf({ path: dir + '/sample-paper.pdf', format: 'A4', printBackground: true, margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' } });

  fs.writeFileSync(dir + '/notes.md', '# Reading notes on SPAD arrays\n\nTCSPC histograms are the core abstraction. See section 2 for the timing chain.\n\n- pile-up correction\n- afterpulsing hold-off\n- fill factor vs. stacking\n\n$$ \\tau = \\frac{1}{N} \\sum_i t_i $$\n');
  fs.writeFileSync(dir + '/excerpt.txt', 'Excerpt from a review on single-photon detectors.\n\nSPAD arrays allow per-pixel time-of-flight. TCSPC records the arrival histogram. PDE and DCR limit the useful range.\n');
  await browser.close();
  console.log('fixtures ready', fs.readdirSync(dir).join(', '));
})();

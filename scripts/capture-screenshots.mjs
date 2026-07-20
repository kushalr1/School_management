import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, '..', 'screenshots');
const baseUrl = 'http://localhost:8080';

async function capture() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screenshotsDir, 'login.png'), fullPage: false });

  await page.fill('#username', 'admin');
  await page.fill('#password', 'admin123');
  await page.selectOption('#userType', 'admin');
  await page.click('.login-btn');
  await page.waitForSelector('#mainApp', { state: 'visible', timeout: 10000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotsDir, 'dashboard.png'), fullPage: true });

  await page.click('button.btn-success:has-text("Create New Class")');
  await page.waitForSelector('#classModal', { state: 'visible' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(screenshotsDir, 'create-class-modal.png'), fullPage: false });

  await page.fill('#className', 'Class 10A');
  await page.fill('#classDescription', 'Science stream - Section A');
  await page.fill('#classTeacher', 'Mrs. Sharma');
  await page.click('#classForm button[type="submit"]');
  await page.waitForTimeout(1000);

  await page.fill('#studentName', 'Rahul Kumar');
  await page.fill('#studentId', 'STU-2025-001');
  await page.selectOption('#studentClass', { label: 'Class 10A' });
  await page.click('#studentForm button[type="submit"]');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(screenshotsDir, 'students-list.png'), fullPage: true });

  await page.click('button.btn-info:has-text("View All Students")');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotsDir, 'all-students.png'), fullPage: true });

  await browser.close();
  console.log('Screenshots saved to screenshots/');
}

capture().catch((err) => {
  console.error(err);
  process.exit(1);
});

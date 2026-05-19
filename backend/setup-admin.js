/* ===================================================
   setup-admin.js — إنشاء حساب المدير عند أول تشغيل
   الاستخدام: node setup-admin.js
   =================================================== */

require('dotenv').config();
const bcrypt  = require('bcryptjs');
const readline = require('readline');
const { getDB } = require('./db/connection');
const { BCRYPT_ROUNDS } = require('./config');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(r => rl.question(q, r));

async function main() {
  const db = getDB();

  const existing = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get();
  if (existing.c > 0) {
    console.log('\n⚠️  يوجد مدير مسبقاً في قاعدة البيانات.');
    const cont = await ask('هل تريد إضافة مدير آخر؟ (نعم/لا): ');
    if (!cont.includes('نعم') && cont.toLowerCase() !== 'yes') { rl.close(); return; }
  }

  console.log('\n═══════════════════════════════════════');
  console.log('  إعداد حساب مدير المدرسة');
  console.log('═══════════════════════════════════════\n');

  const name     = await ask('اسم المدير: ');
  const email    = await ask('البريد الإلكتروني: ');
  const password = await ask('كلمة المرور (6 أحرف على الأقل): ');
  const phone    = await ask('رقم الهاتف (اختياري): ');

  if (!name || !email || password.length < 6) {
    console.error('\n❌ بيانات غير مكتملة أو كلمة المرور قصيرة جداً');
    rl.close(); return;
  }

  const id     = 'adm_' + Date.now().toString(36);
  const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    db.prepare(`
      INSERT INTO users (id, name, role, email, password, phone)
      VALUES (?, ?, 'admin', ?, ?, ?)
    `).run(id, name.trim(), email.toLowerCase().trim(), hashed, phone.trim() || null);

    console.log('\n✅ تم إنشاء حساب المدير بنجاح!');
    console.log(`   البريد: ${email}`);
    console.log(`   المعرف: ${id}`);
    console.log('\nالآن شغّل الخادم: node server.js');
  } catch(e) {
    if (e.message.includes('UNIQUE')) {
      console.error('\n❌ البريد الإلكتروني مستخدم مسبقاً');
    } else {
      console.error('\n❌ خطأ:', e.message);
    }
  }

  rl.close();
}

main().catch(e => { console.error(e); process.exit(1); });

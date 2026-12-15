// Brief bilingual answers link to the public pages that describe each limitation.
const guides = [
  [/\bagents?\b|\bagentguard\b|ایجنت|عامل هوش مصنوعی|مجوز عامل/i,'/#agent-demo',
    'MalGuard for AI agents is in development. In the demo you can change the action, target folder and approval. Approval cannot override the folder boundary. No action runs.',
    'مالگارد برای ایجنت‌ها در دست توسعه است. در دمو نوع درخواست، پوشه و تأیید را تغییر دهید. تأیید کاربر محدودیت پوشه را لغو نمی‌کند. هیچ دستور واقعی اجرا نمی‌شود.'],
  [/sha[ -]?256|fingerprint|hash|هش|اثر انگشت/i,'/workspace/#files',
    'Choose a file up to 20 MiB in Workspace and select Calculate SHA-256. Compare the entire result with the publisher’s digest. A match identifies the bytes, not whether they are safe.',
    'در بخش فایل‌های فضای کار، فایلی تا ۲۰ مگابایت انتخاب کنید و SHA-256 را محاسبه کنید. تمام هش را با مقدار منتشرشده توسط ناشر مقایسه کنید. تطابق فقط یکسان بودن بایت‌ها را نشان می‌دهد.'],
  [/https?\b|encrypted|رمزنگاری|رمزگذاری/i,'/research/scan-result-limits.html',
    'HTTPS requests an encrypted connection. It cannot tell you who controls the page or whether a download is safe. The local inspector reads only the address.',
    'HTTPS اتصال رمزگذاری‌شده درخواست می‌کند. این به‌تنهایی معتبر بودن صفحه یا سالم بودن فایل را ثابت نمی‌کند. بررسی محلی فقط متن نشانی را می‌خواند.'],
  [/android|اندروید/i,'/gamescam-guard-android.html','Game Scam Guard is available for Android 8.0 and later. Check its release page for the signed package and verification details.','نسخهٔ اندروید Game Scam Guard برای اندروید ۸ به بالا عرضه شده است. بستهٔ امضاشده و روش تأیید آن را در صفحهٔ انتشار ببینید.'],
  [/gta\s*(vi\b|6)|جی تی ای ۶/i,'/gta6-security.html','The GTA VI Security Center documents fake download claims and lets you review an address locally. It does not host game downloads.','مرکز امنیت GTA VI ادعاهای دانلود جعلی را مستند می‌کند و ابزار بررسی محلی نشانی دارد. فایل بازی در این صفحه ارائه نمی‌شود.'],
  [/\b(mods?|gta|gta5)\b|ماد|مود بازی/i,'/gta-guard.html','GTA Guard inspects supported GTA 5 mods on Windows x64 without running them. Review the evidence and any gaps in coverage before installing.','GTA Guard مادهای پشتیبانی‌شدهٔ GTA 5 را در ویندوز ۶۴ بیتی بدون اجرا بررسی می‌کند. پیش از نصب، شواهد و محدودیت‌های بررسی را بخوانید.'],
  [/link|\burl\b|website|آدرس|لینک|پیوند|نشانی/i,'/workspace/#links',
    'Paste the address into Workspace to check its structure locally. For a public page, Game Scam Guard can inspect more signals online. Neither check guarantees that the destination is safe.',
    'نشانی را در فضای کار وارد کنید تا ساختارش در مرورگر بررسی شود. برای صفحهٔ عمومی، Game Scam Guard نشانه‌های بیشتری را آنلاین بررسی می‌کند. هیچ‌یک ایمنی مقصد را تضمین نمی‌کند.'],
  [/upload|privacy|private|data sent|حریم|ارسال|آپلود/i,'/privacy.html','Workspace computes fingerprints locally. Online checks have separate data requirements. Review the tool’s notice before sharing a file, an address or a prompt.','فضای کار اثر انگشت فایل را داخل مرورگر محاسبه می‌کند. برای ابزارهای آنلاین، قبل از ارسال فایل، نشانی یا پیام، توضیح مربوط به داده‌ها را بخوانید.'],
  [/account|sign.in|login|حساب|ورود/i,'/ai/','Ask AI works as a guest. Site answers use public guides. For a general question you can choose a model if available, or open the full chat.','برای استفاده از دستیار حساب لازم نیست. پاسخ‌های سایت از راهنماهای عمومی می‌آیند. برای سؤال عمومی می‌توانید در صورت دسترسی مدل را انتخاب کنید یا گفت‌وگوی کامل را باز کنید.'],
  [/contact|support|تماس|پشتیبانی/i,'/contact.html','Open Contact for MalGuard’s support channels. Use the private reporting form for sensitive concerns.','راه‌های ارتباطی در صفحهٔ تماس آمده‌اند. برای موارد حساس از فرم گزارش خصوصی استفاده کنید.'],
  [/report|گزارش/i,'/report.html','Use the report form and choose the category that fits. Leave out passwords, access tokens and private files.','در فرم گزارش، دستهٔ مناسب را انتخاب کنید. رمز عبور، توکن دسترسی و فایل خصوصی نفرستید.'],
  [/download|install|دانلود|نصب/i,'/download.html','Check Downloads for platform availability and verification instructions. Compare the published checksum before installing a release.','در صفحهٔ دانلود، سیستم‌های پشتیبانی‌شده و روش تأیید فایل را ببینید. پیش از نصب، هش را با مقدار منتشرشده مقایسه کنید.'],
  [/scan|verdict|safe|امن|اسکن|نتیجه/i,'/research/scan-result-limits.html','A scan reports what it could check. Look for missing evidence, unsupported formats and unavailable sources before deciding whether to proceed.','هر گزارش فقط موارد بررسی‌شده را پوشش می‌دهد. قالب‌های پشتیبانی‌نشده، منابع خارج از دسترس و شواهد ناقص را هم در نظر بگیرید.']
];
let library;
const tokens = s => s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(t=>!['the','how','does','can','for','and','with','what','that','this','are','you','why','about','from','where','which','malguard'].includes(t)) || [];
export async function answer(question,page,inspection) {
  const fa=/[؀-ۿ]/.test(question);
  if (inspection && /last check|my (?:scan|result)|why.*fail|what failed|this (?:scan|result)|نتیجه.{0,8}(?:من|آخر)|بررسی آخر|چرا.*رد/i.test(question)) {
    const {mode,passed}=inspection;
    const labels={
      Link:[['HTTPS','sign-in details','hostname'],['HTTPS','مشخصات ورود','میزبان']],
      File:[['content','UTF-8','SHA-256'],['محتوا','UTF-8','SHA-256']],
      Agent:[['action','scope','approval'],['نوع درخواست','محدوده','مجوز']],
      'AI Action':[['draft','scope','approval'],['پیش‌نویس','محدوده','مجوز']]
    }[mode];
    const missing=labels[fa?1:0].filter((_,i)=>!passed[i]);
    if (fa) return [missing.length?'در آخرین بررسی این موارد نیاز به بازبینی داشتند: '+missing.join('، ')+'.':'هر سه مورد بررسی‌شده قبول شدند. این نتیجه تضمین ایمنی نیست.','#malguard-ai-preview'];
    return [missing.length?'The last check flagged '+missing.join(' and ')+'. '+(mode==='Link'?'The browser inspected the address without visiting the site.':'Review the details before proceeding.'):'All three checks passed. This only describes the checks shown, not overall safety.','#malguard-ai-preview'];
  }
  const words=new Set(tokens(question));
  const summary=/summari[sz]e|this page|خلاصه|این صفحه/i.test(question);
  const guide=guides.find(([r])=>r.test(question));
  if (!summary && guide) return [guide[fa?3:2],guide[1]];
  if (!summary && /^(hi|hello|hey|سلام|what is malguard|مالگارد چیست|malguard)[!?.؟\s]*$/i.test(question)) return [fa?'سلام! مالگارد در حال توسعهٔ کنترل مجوز ایجنت‌هاست. می‌توانید دموی آن را امتحان کنید یا دربارهٔ بررسی لینک، فایل و ماد بازی بپرسید.':'MalGuard is developing permission controls for AI agents. Try the simulation or ask about the available link, file and game mod tools.','/docs.html'];
  if(!library) {
    try {
      const result=await fetch(new URL('./library.json',import.meta.url),{credentials:'omit'});
      if(result.ok) {
        const index=await result.json();
        if(Array.isArray(index)) library=index;
      }
    } catch { /* Static topic answers still work if the larger index is temporarily unreachable. */ }
  }
  let best,score=0;
  for (const [title,heading,text,path] of library ?? []) {
    const here=page===path.split('#')[0];
    if(summary && here) return [text,path];
    if(fa!==/[؀-ۿ]/.test(text)) continue;
    const body=new Set(tokens(text)), header=new Set(tokens(title+' '+heading));
    let rank=0;
    for(const word of words) rank+=(body.has(word)?2:0)+(header.has(word)?1:0);
    if(rank>=Math.max(2,words.size*.8) && rank+(here ? 0.5 : 0)>score) {
      score=rank+(here ? 0.5 : 0);best=[text,path];
    }
  }
  if (best) return best;
  return [fa?'در راهنمای سایت جواب دقیقی پیدا نکردم. برای سؤال عمومی، اگر مدل در دسترس است حالت مدل را انتخاب کنید.':'I couldn’t find an exact answer in the guides. For general questions, switch to a model if available.','/ai/'];
}

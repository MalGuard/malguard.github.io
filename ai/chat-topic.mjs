const arabicDigits='٠١٢٣٤٥٦٧٨٩',persianDigits='۰۱۲۳۴۵۶۷۸۹';
export function normalizeChatSearch(value){
 return String(value??'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
  .replace(/[\u0640\u064b-\u065f\u0670]/g,'').replace(/[\u200c\u200d]/g,' ')
  .replace(/[۰-۹٠-٩]/g,char=>String(Math.max(arabicDigits.indexOf(char),persianDigits.indexOf(char))))
  .replace(/\s+/g,' ').trim();
}
export function matchesChat(chat,query){
 if(!query)return true;
 const terms=query.split(' ');
 const fields=[chat.title,...chat.messages.map(message=>message.text)].map(normalizeChatSearch);
 return terms.every(term=>fields.some(field=>field.includes(term)));
}
const smallTalk=/^(?:(?:hi|hello|hey|greetings|thanks|thank you|good (?:morning|evening)|how are you|yes|no|ok(?:ay)?|hi there|سلام|درود|سلام علیکم|صبح بخیر|شب بخیر|خوبی|چطوری|حالت چطوره|ممنون|مرسی|تشکر|بله|نه|باشه|خب|بعدی|ادامه بده)(?:\s*[,،!?.؟]+\s*|\s+|$))+$/iu;
const peel=/^(?:(?:سلام(?: علیکم)?|درود|خب|حالا|میشه|می شه|می تونی|میتونی|آیا|لطفا|لطفاً|برام|برای من|بهم|به من|توضیح بده|یه|یک|hello|hi|hey|please|can you|could you|would you|how (?:do i|to)|tell me about|explain|what (?:is|are)|give me|write|create|build|a|an)(?:[\s،,:!؟]+|$))+/iu;
const endWords=/(?:\s+(?:رو|را|چیه|چیست|چیه؟|چطوره|چطور است|می خوام|میخوام|بگو|توضیح بده|بنویس|بساز|کن|please|for me))+$/iu;
const replyStyleOnlyFA=/^(?:فقط\s+)?(?:(?:در|با)\s+)?(?:یک|یه|دو|سه|چند)\s+(?:جمله|خط|کلمه)(?:[\s\u200cٔ‌ی]+(?:کوتاه|ساده|فارسی|انگلیسی|بگو|جواب بده|پاسخ بده|بنویس))*$/u;
const tasks=[
 [/\b(?:compare|versus|vs\.?|differences? between)\b|(?:مقایسه|تفاوت|فرق)/iu,'Comparison','مقایسه'],
 [/\b(?:debug|fix|troubleshoot|error)\b|(?:اشکال|ایراد|رفع خطا|مشکل|باگ)/iu,'Troubleshooting','رفع اشکال'],
 [/\b(?:design|redesign)\b|(?:طراحی|ظاهر)/iu,'Design','طراحی'],
 [/\b(?:learn|teach|tutorial|explain)\b|(?:یاد بده|یادگیری|آموزش|توضیح بده)/iu,'Guide','راهنما'],
 [/\b(?:write|create|build|implement)\b|(?:بساز|بنویس|پیاده سازی)/iu,'Building','ساخت']
];
export function suggestChatTitle(messages){
 if(!messages.some(m=>m.role==='assistant'&&m.text.trim()))return '';
 for(const message of messages){
  if(message.role!=='user')continue;
  const source=message.text.slice(0,1000).split(/\x60\x60\x60/)[0].replace(/https?:\/\/[^\s]+/gi,' ')
   .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
  const normalized=normalizeChatSearch(source);
  if(!normalized||smallTalk.test(normalized))continue;
  const fa=/[\u0600-\u06ff]/u.test(source),task=tasks.find(([pattern])=>pattern.test(normalized));
  const clauses=source.split(/[؟?!؛;]+|\.(?:\s|$)/u).map(clause=>clause.trim()).filter(Boolean);
  const titleClause=clauses.find(clause=>{
   const semantic=normalizeChatSearch(clause.replace(peel,'').trim());
   return semantic&&!smallTalk.test(semantic)&&!(fa&&replyStyleOnlyFA.test(semantic));
  });
  let topic=(titleClause||'').replace(peel,'').replace(/^[\s،,:!؟]+/u,'').replace(endWords,'').trim();
  if(!topic||smallTalk.test(normalizeChatSearch(topic))||!/[\p{L}\p{N}]/u.test(topic))continue;
  topic=topic.split(/\s+/u).slice(0,8).join(' ');
  if(topic.length>80)topic=topic.slice(0,80).trim();
  if(task&&!task[0].test(topic)){
   const prefix=fa?task[2]:task[1];topic=prefix+': '+topic;
  }
  return (fa?topic:topic.charAt(0).toUpperCase()+topic.slice(1)).slice(0,100);
 }
 return '';
}

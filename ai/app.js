import {collectLocalContext,localIntent,locationModeKey,locationReply,locateOnce,positionHelp,readLocationMode,saveLocationMode} from './local-context.mjs?v=6';
import {resolveWeatherCityTurn} from './weather-city.mjs?v=1';
import {createChatLibrary} from './library.mjs?v=status-fa-20261111';
import {createNavigation} from './navigation.mjs?v=workspace-20261205';
import {renderResearchEvidence,attachResearchCitations} from './research-ui.mjs?v=auto-web1';
import {eligibleQuery,lookupForDevice,runDeviceWebTurn} from './automatic-web.mjs?v=model-web1';
import {mediaFromCatalog,toMediaPayload,callMedia,MEDIA_LIMIT_BYTES} from './media-client.mjs?v=20261108-media1';
import {installExperienceV2,syncExperienceV2} from './experience-v2.mjs?v=workspace-20261205';
import {errorMessage} from './error-message.mjs?v=openrouter-routing-20261104-code-budget-20261204-charged-only-auto-web1';
import {publicFailure,retryDetails} from './service-errors.mjs?v=account-quota-20261030';
import {apiUrl,readStream} from './client.mjs?v=vercel-auth-stable-20261103';
import {readPermissions,savePermissions,revokePermissions} from './permissions.mjs?v=auto-web1';
import {planChat,planCloudChat,cloudModelOffered} from './routing.mjs?v=smart-router-tiers-20261028';
import {fetchCFModels,unavailableCFModels,fetchCFUsage,callCFModel,CF_DEFAULTS,isNewCloudModel} from './cloudflare-models.mjs?v=search-auto-20261108-usage-20261201-code-budget-20261204-model-web1-auto-tier1';
import {localModels,localCapabilityDetails,createLocalChat} from './local-models.mjs?v=model-web1';
import {replyLanguage} from './language.mjs';
import {answerIdentityQuestion} from './identity.mjs?v=founder-name-20261029';
import {typeText,formatElapsed} from './reply-motion.mjs';
import {desktopModels,createDesktopChat} from './desktop-models.mjs?v=model-web1';
import {detectDevice,assessDesktopModel} from './model-compatibility.mjs?v=hardware-check-20261030';
import {renderRichText} from './code-view.mjs?v=codex-chat-20261025';
import {createUsageView} from './usage-view.mjs?v=20261202-brands-charged-only-quiet';
import {createAccount} from './account.mjs?v=account-state-20261204-quiet';
import {createBuilder} from './builder.mjs?v=qwen-coder-restored-20261026';
import {parseProposal} from './build-project.mjs?v=codex-chat-20261025';
const $=id=>document.getElementById(id);
const names={gta_guard:'GTA Guard',game_scam_guard:'Game Scam Guard',ai_web:'AI Web',malwarebazaar:'MalwareBazaar',urlhaus:'URLhaus',file_sandbox:'File sandbox',url_sandbox:'Link sandbox'};
let locale='en',service,busy=false,serviceLoading=true;
try{if(localStorage.getItem('malguard.ai.locale.v1')==='fa')locale='fa';}catch{}

let activeTurn,weatherContinuation;
const CITY_PROMPT_TTL=5*60*1000;
let localReady=false,localCapabilityReason='checking',modelsInitialized=false;
let lastSelectedModel='';
let cloudDefaultApplied=false,modelChosen=false,cfModels=[],accountUsage=null,cfQuotaEnabled=false,cfThinkingByMode={chat:false,work:false,code:false},thinkingEnabled=false;
let cfCatalogError=false,cfCatalogLoading=false,cfCatalogLastAttempt=0,cfNativeWebAvailable=false;
let mediaCaps={analyze:false,generate:false},mediaAction='off',mediaFile=null;
let localOfferPending=false;
let preferredLocal;try{preferredLocal=localStorage.getItem('malguard.ai.localModel.v1');}catch{}
const localChat=createLocalChat(),downloadPermissions=new Set();
const preparedModels=new Set();
let preparingModel;
let welcomeSeen=false;try{welcomeSeen=localStorage.getItem('malguard.ai.welcome.v3')==='seen';}catch{}
const conversations={chat:{history:[],modelHistory:[],draft:'',model:CF_DEFAULTS.chat},worker:{history:[],modelHistory:[],draft:'',model:CF_DEFAULTS.work},build:{history:[],modelHistory:[],draft:'',model:CF_DEFAULTS.code}};
let projectOpen=false;
let activeMode='chat',history=conversations.chat.history,modelHistory=conversations.chat.modelHistory;
const desktopChat=createDesktopChat();
const desktopDevice=detectDevice({userAgent:navigator.userAgent,platform:navigator.userAgentData?.platform||navigator.platform,maxTouchPoints:navigator.maxTouchPoints,mobileHint:navigator.userAgentData?.mobile});
const builder=createBuilder({locale:()=>locale});
const account=createAccount({button:$('account'),locale:()=>locale,onChange:profile=>{if(!profile){stopTurn();weatherContinuation=undefined;}accountUsage=null;navigation.profile(profile);library.profile(profile);document.body.classList.toggle('auth-required',!profile);$('entry-gate').hidden=!!profile;$('entry-retry').hidden=!!profile||!account.hasSavedSession();if(profile){void loadAccountUsage();$('message').focus();return;}for(const state of Object.values(conversations)){state.history.length=0;state.modelHistory.length=0;state.draft='';}builder.reset();projectOpen=false;$('message').value='';$('conversation').replaceChildren();$('remove-file').click();$('revoke-permissions').click();renderStatus();}});
const usageView=createUsageView({locale:()=>locale,getUsage:()=>accountUsage,refresh:()=>loadAccountUsage(),hasSession:()=>!!account.getToken()&&!account.isBlocked(),getModel:()=>{const id=activeMode==='worker'?$('workspace-model').value:$('model').value,m=cfModels.find(x=>x.id===id&&x.available);return {cloud:!!m&&(activeMode!=='worker'||$('workspace-tool').value==='auto'&&!$('file').files?.length),key:thinkingEnabled?(activeMode==='build'?'workers_ai:@cf/openai/gpt-oss-120b':'workers_ai:@cf/openai/gpt-oss-20b'):m?.quotaKey||id};},availableAlternatives:(usage,activeKey)=>{const select=activeMode==='worker'?$('workspace-model'):$('model');return [...select.options].filter(o=>!o.disabled&&!o.value.startsWith('__')&&o.value&&o.value!=='auto'&&o.value!==select.value).map(o=>{const m=cfModels.find(x=>x.id===o.value&&x.available);return {id:o.value,label:o.textContent,key:m?.quotaKey||m?.id||o.value,cloud:!!m,local:localReady&&Object.hasOwn(localModels,o.value)};}).filter(m=>m.key!==activeKey&&(m.cloud||m.local));},changeModel:id=>{const el=activeMode==='worker'?$('workspace-model'):$('model');el.value=id;el.dispatchEvent(new Event('change',{bubbles:true}));}});
const navigation=createNavigation({account,onLanguage:()=>{locale='en';translate();}});
$('entry-signin').onclick=()=>account.open(false);$('entry-signup').onclick=()=>account.open(true);
let restoringEntry;
function quietRestore(){
 if(restoringEntry)return restoringEntry;
 const gate=$('entry-gate'),status=$('entry-session-status'),retry=$('entry-retry');
 if(!account.hasSavedSession()){delete gate.dataset.sessionEntry;retry.hidden=true;return Promise.resolve(false);}
 status.textContent=locale==='fa'?'در حال باز کردن گفت‌وگو…':'Opening your chat…';
 gate.dataset.sessionEntry='checking';
 retry.hidden=true;
 restoringEntry=account.restore().finally(()=>{
  restoringEntry=null;
  const waiting=!account.getToken()&&account.hasSavedSession()&&!account.isBlocked();
  if(waiting){
   gate.dataset.sessionEntry='retry';
   status.textContent=locale==='fa'?'ارتباط برقرار نشد. نشست ذخیره‌شده هنوز پاک نشده.':'Could not connect. Your saved session has been kept.';
  }else delete gate.dataset.sessionEntry;
  retry.hidden=!waiting;
 });
 return restoringEntry;
}
$('entry-retry').onclick=()=>void quietRestore();
window.addEventListener('online',()=>{if(!account.getToken()&&account.hasSavedSession()&&!account.isBlocked())void quietRestore();});
const library=createChatLibrary({account,snapshot:()=>({mode:activeMode,title:(history.find(item=>item.bubble)?.bubble||'New chat').slice(0,100),messages:history.flatMap(item=>item.bubble?[{role:'user',text:String(item.bubble).slice(0,12000)}]:item.response?.generated?.text?[{role:'assistant',text:item.response.generated.text.slice(0,12000)}]:[]).slice(-64)}),restore:chat=>{weatherContinuation=undefined;switchMode(chat.mode);history.length=0;modelHistory.length=0;for(const message of chat.messages){if(message.role==='user')history.push({bubble:message.text});else history.push({response:{generated:{text:message.text,provider:'Saved chat',model:'History'}}});modelHistory.push({role:message.role,content:message.text.slice(0,2000)});}modelHistory.splice(0,Math.max(0,modelHistory.length-8));$('message').value='';translate();}});
let desktopConnecting=false,desktopDownloading=false,desktopDownloadController;
const permissionInputs={fileUpload:'file-consent',websiteFetch:'website-consent',remoteLookup:'lookup-consent',automaticWeb:'automatic-web-consent',modelShare:'model-consent'};
const copy={
 fa:{skip:'رفتن به گفت‌وگو',private:'حریم خصوصی، پیش‌فرض',workspace:'فضای بررسی',tools:'ابزارهای امنیتی',toolsHint:'هر بررسی، با منبع و محدودیت روشن.',scope:'تحلیل ایستا؛ بدون اجرای نمونه یا دانلود بدافزار.',privacy:'سیاست حریم خصوصی',title:'از شواهد شروع کنیم.',subtitle:'فایل، هش یا لینک را بررسی کنید. نتیجهٔ هر ابزار، همراه با منبع، زمان و محدودیت‌های واقعی نمایش داده می‌شود.',modelNotice:'مدل زبانی متصل نیست. درخواست‌ها با قواعد مشخص به ابزارها هدایت می‌شوند؛ این رابط گفت‌وگوی مولد ندارد.',choose:'انتخاب ابزار',auto:'انتخاب خودکار',input:'لینک، هش یا درخواست شما',placeholder:'یک لینک عمومی یا هش SHA-256 وارد کنید…',attach:'＋ انتخاب فایل · حداکثر ۱ MiB',remove:'حذف',consent:'رضایت برای همین درخواست',fileConsent:'ارسال فایل به سرور MalGuard برای تحلیل ایستا در حافظه؛ بدون ذخیره یا ارسال به پایگاه‌های تهدید.',websiteConsent:'دریافت HTML از سایت عمومی و مسیر انتقال آن؛ آدرس برای DNS و مقصدهای مشاهده‌شده قابل مشاهده خواهد بود.',lookupConsent:'ارسال هش به MalwareBazaar، URL به URLhaus، متناسب با ابزار؛ بررسی OpenPhish در صورت فعال بودن سرور.',modelConsent:'ارسال متن همین پیام به Gemini یا Workers AI، فقط در صورت اتصال مدل. شواهد فایل و ابزار به مدل ارسال نمی‌شوند.',clear:'پاک‌کردن گفت‌وگو',send:'شروع بررسی ↗',retention:'تاریخچه فقط در حافظهٔ همین صفحه است؛ با بستن یا تازه‌کردن پاک می‌شود. نبود یافته تضمین امنیت نیست. اطلاعات محرمانه ارسال نکنید.',available:'آمادهٔ بررسی',configured:'تنظیم‌شده؛ اتصال تأیید نشده',disabled:'غیرفعال',offline:'ارتباط با بک‌اند برقرار نشد. بررسی انجام نشده است.',connected:'متصل به بک‌اند · آمادهٔ درخواست',serviceDisabled:'بک‌اند هنوز برای استفاده فعال نشده است.',working:'در حال بررسی',suspicious:'شواهد مخرب یا مشکوک شناسایی شد.',no_evidence:'شواهد مخرب در بررسی‌های انجام‌شده یافت نشد.',insufficient:'اطلاعات کافی برای نتیجه‌گیری وجود ندارد.',error:'بررسی به دلیل خطای سرویس تکمیل نشد.',evidence:'شواهد و مشاهدات',sources:'منابع',limits:'محدودیت‌ها',metadata:'جزئیات بررسی',fileTooLarge:'حجم فایل باید بین ۱ بایت و ۱ MiB باشد.',consentMissing:'پیش از ارسال، رضایت مربوط به فایل، سایت، پایگاه تهدید یا مدل را انتخاب کنید.',invalid:'درخواست پذیرفته نشد؛ ورودی و رضایت مربوط به ابزار را بررسی کنید.',rate:'تعداد درخواست‌ها به سقف مجاز رسید.',generated:'پاسخ مدل · تحلیل امنیتی نیست',modelReady:'مدل تنظیم‌شده: Gemini؛ اتصال زنده هنوز تأیید نشده است.',modelOff:'مدل زبانی: غیرفعال',streamError:'پاسخ کامل دریافت نشد؛ نتیجه‌ای برای تأیید وجود ندارد.'},
 en:{skip:'Skip to conversation',private:'Private by default',workspace:'INSPECTION WORKSPACE',tools:'Security tools',toolsHint:'Every check, with sources and clear limits.',scope:'Static analysis. No sample execution or malware downloads.',privacy:'Privacy policy',title:'Start with the evidence.',subtitle:'Inspect a file, hash or link. Each tool reports its evidence, sources, check time and real limitations.',modelNotice:'A language model is not connected. Explicit rules route requests to tools; generative chat is unavailable.',choose:'Tool',auto:'Choose automatically',input:'Your URL, hash or request',placeholder:'Enter a public URL or SHA-256 hash…',attach:'＋ Choose file · up to 1 MiB',remove:'Remove',consent:'Consent for this request',fileConsent:'Send the file to MalGuard for static analysis in memory, without storage or submission to threat databases.',websiteConsent:'Retrieve public HTML and observed redirects; DNS resolvers and destinations will see the address.',lookupConsent:'Send the hash to MalwareBazaar, URL to URLhaus as appropriate; check OpenPhish if enabled on the server.',modelConsent:'Send this message to Gemini or Workers AI only if a model is connected. File/tool evidence is never sent to the model.',clear:'Clear conversation',send:'Start inspection ↗',retention:'History stays in this page’s memory and disappears on close or refresh. No findings do not guarantee safety. Do not submit secrets.',available:'Ready to check',configured:'Configured · unverified',disabled:'Disabled',offline:'Backend unavailable. No checks were performed.',connected:'Backend connected · ready',serviceDisabled:'The backend is not enabled for use yet.',working:'Checking',suspicious:'Malicious or suspicious evidence identified.',no_evidence:'No malicious evidence found in the checks performed.',insufficient:'Insufficient information to draw a conclusion.',error:'Inspection incomplete because of a service error.',evidence:'Evidence and observations',sources:'Sources',limits:'Limitations',metadata:'Inspection details',fileTooLarge:'File size must be between 1 byte and 1 MiB.',consentMissing:'Select the relevant file, website, lookup or model consent before submitting.',invalid:'Request rejected. Check the input and consent for the selected tool.',rate:'The request limit was reached.',generated:'Model response · not a security analysis',modelReady:'Gemini configured; live connection not yet verified.',modelOff:'Language model: disabled',streamError:'The full response was not received; no result can be confirmed.'}
};
Object.assign(copy.fa,{modeLabel:'حالت',chatMode:'چت',workerMode:'بررسی خودکار',permissionSettings:'دسترسی‌ها و حریم خصوصی',revoke:'لغو همهٔ مجوزها',consent:'مجوزها یک‌بار ذخیره می‌شوند و هر زمان قابل لغو هستند.',title:'سلام، از کجا شروع کنیم؟',subtitle:'گفت‌وگو کنیم، جست‌وجو کنیم یا چیزی را بررسی کنیم.',placeholder:'پیام بده، سؤال بپرس یا لینک بفرست…',send:'ارسال',modelNotice:'در حالت چت با مدل گفت‌وگو می‌کنی؛ در حالت بررسی خودکار، فایل و سایت با ابزارها بررسی می‌شوند.',chatHint:'گفت‌وگوی عادی و فنی، همراه با بررسی خودکار فایل و سایت.',workerHint:'فقط بررسی فایل، هش و سایت؛ برای پرسش‌های عمومی از چت استفاده کن.'});
Object.assign(copy.en,{modeLabel:'Mode',chatMode:'Chat',workerMode:'Automatic inspection',permissionSettings:'Permissions and privacy',revoke:'Revoke all permissions',consent:'Permissions are saved once and can be revoked at any time.',title:'Hello. Where shall we start?',subtitle:'Talk it through, explore the web or inspect a file or link.',placeholder:'Send a message, ask a question or paste a link…',send:'Send',modelNotice:'Chat supports conversation. Automatic inspection focuses on files and websites with security tools.',chatHint:'General and technical conversation, with automatic file and URL inspection.',workerHint:'File, hash and website inspection only. Use Chat for general questions.'});
Object.assign(copy.fa,{modelLabel:'مدل گفت‌وگو',modelConsent:'ارسال متن گفت‌وگو به ارائه‌دهندهٔ مدل انتخاب‌شده؛ فایل و شواهد ابزارها ارسال نمی‌شوند.',placeholder:'هرچه می‌خواهی بپرس…',home:'سایت اصلی',suggestChat:'گفت‌وگو کنیم',suggestWebsite:'بررسی یک سایت',suggestFile:'بررسی یک فایل',websitePrompt:'این سایت را بررسی کن: ',chatPrompt:'سلام!',clear:'گفت‌وگوی تازه',modelNotice:'وضعیت واقعی اتصال مدل و ابزارها از سرور دریافت می‌شود.'});
Object.assign(copy.en,{modelLabel:'Chat model',modelConsent:'Send conversation text to the selected model provider. Files and tool evidence are never sent to the model.',placeholder:'Ask anything…',home:'Main site',suggestChat:'Let’s talk',suggestWebsite:'Check a website',suggestFile:'Inspect a file',websitePrompt:'Check this website: ',chatPrompt:'Hello!',clear:'New conversation',modelNotice:'Model and tool availability are reported by the server.'});
Object.assign(copy.en,{localChecking:'Checking this device…',localSecure:'Open MalGuard over HTTPS to use local models.',localNoWebGPU:'This browser does not expose WebGPU. Try an up-to-date supported browser on a compatible device.',localNoAdapter:'A compatible GPU could not be started. Close other apps or try a supported browser and device.',localNoF16:'This device does not support the GPU feature required by these models. Use an available cloud model or a different device.',retryLocal:'Check device again',localTooLong:'This device model accepts short requests (up to 600 characters). Choose a cloud model for longer text.',localDownload:'Download on-device model',download:'Download',cancel:'Cancel',stop:'Stop',chooseLocal:'On-device models',clearModels:'Remove downloaded models',localOff:'On-device models require compatible WebGPU and sufficient GPU memory.',localFailed:'On-device response could not finish. Check device support, memory and network. No cloud fallback was used.',localLoading:'Loading on-device model',localWorking:'Generating on your device',localRemoved:'Downloaded models removed.',researchLimit:'Search excerpts are not independently verified source pages.'});
Object.assign(copy.fa,{localChecking:'در حال بررسی دستگاه…',localSecure:'برای اجرای مدل محلی سایت را با HTTPS باز کنید.',localNoWebGPU:'این مرورگر WebGPU را ارائه نمی‌کند؛ مرورگر به‌روز و دستگاه سازگار را امتحان کنید.',localNoAdapter:'پردازندهٔ گرافیکی سازگار در دسترس نیست؛ برنامه‌های دیگر را ببندید یا دستگاه دیگری را امتحان کنید.',localNoF16:'دستگاه قابلیت گرافیکی موردنیاز این مدل‌ها را ندارد؛ مدل ابری یا دستگاه دیگری را انتخاب کنید.',retryLocal:'بررسی دوبارهٔ دستگاه',localTooLong:'مدل روی دستگاه درخواست کوتاه، حداکثر ۶۰۰ نویسه، می‌پذیرد. برای متن طولانی مدل ابری را انتخاب کن.',localDownload:'دانلود مدل روی دستگاه',download:'دانلود',cancel:'انصراف',stop:'توقف',chooseLocal:'مدل‌های روی دستگاه',clearModels:'حذف مدل‌های دانلودشده',localOff:'مدل‌های روی دستگاه به WebGPU سازگار و حافظهٔ گرافیکی کافی نیاز دارند.',localFailed:'پاسخ روی دستگاه کامل نشد؛ پشتیبانی مرورگر، حافظه و اینترنت را بررسی کن. به مدل ابری منتقل نشد.',localLoading:'در حال بارگذاری مدل روی دستگاه',localWorking:'در حال پاسخ‌گویی روی دستگاه شما',localRemoved:'مدل‌های دانلودشده حذف شدند.',researchLimit:'صفحهٔ منابع جست‌وجو مستقلاً تأیید نشده است.'});
Object.assign(copy.en,{offerTitle:'Two optional on-device models',offerInfo:"Download a model to chat without a provider's daily message quota. Speed and capacity depend on your device. You can keep using available cloud models without downloading.",offerChoose:'Choose a model',later:'Later',localPrepared:'Selected model is ready on this device.'});
Object.assign(copy.fa,{offerTitle:'دو مدل اختیاری روی دستگاه شما',offerInfo:'با دانلود مدل، بدون سقف پیام روزانهٔ سرویس‌دهنده گفت‌وگو کنید. سرعت و ظرفیت به دستگاه شما بستگی دارد. بدون دانلود هم می‌توانید از مدل‌های ابریِ در دسترس استفاده کنید.',offerChoose:'انتخاب مدل',later:'بعداً',localPrepared:'مدل انتخاب‌شده روی این دستگاه آماده است.'});
const t=k=>copy[locale][k]||k;
Object.assign(copy.en,{onDevice:'ON YOUR DEVICE',welcomeTitle:'Your device. Your conversation.',welcomeInfo:"Choose a light or stronger model and chat without a provider's daily message quota. A one-time download is required; speed and capacity depend on your device.",welcomePrivacy:'Downloads are optional. Local replies run on this device; online search and security tools need a connection and separate permission.',chooseDownload:'Choose a model',cacheNote:'Model files are cached in this browser. Clearing browser data may require another download. Device support does not guarantee enough free memory.',offerInfo:'Choose one model to download. Local chat has no provider daily message quota. Speed, context and capacity depend on your device.',localAvailable:'Local chat is available. Online security tools are unavailable.',downloadNeeded:'Download required before local chat',readyDevice:'Ready on this device',lightModel:'Light · Qwen3 1.7B',strongModel:'Strong · Qwen3 4B',deviceUnsupported:'Local chat needs a WebGPU browser with shader-f16 support. Try an updated compatible browser; downloading is unavailable on this device.',downloadCancelled:'Download stopped. You can retry from On-device models.'});
Object.assign(copy.fa,{onDevice:'روی دستگاه شما',welcomeTitle:'دستگاه شما؛ گفت‌وگوی شما.',welcomeInfo:'یک مدل سبک‌تر یا قوی‌تر انتخاب کنید و بدون سقف پیام روزانهٔ سرویس‌دهنده گفت‌وگو کنید. دریافت اولیهٔ مدل لازم است؛ سرعت و ظرفیت به دستگاه شما بستگی دارد.',welcomePrivacy:'دانلود اختیاری است. پاسخ محلی روی همین دستگاه تولید می‌شود؛ جست‌وجوی آنلاین و ابزارهای امنیتی به اینترنت و مجوز جداگانه نیاز دارند.',chooseDownload:'انتخاب و دانلود مدل',cacheNote:'فایل‌های مدل در این مرورگر ذخیره می‌شوند. پاک کردن داده‌های مرورگر ممکن است به دانلود دوباره نیاز داشته باشد. سازگاری دستگاه، کافی بودن حافظهٔ آزاد را تضمین نمی‌کند.',offerInfo:'یکی از دو مدل را برای دانلود انتخاب کنید. چت محلی سقف پیام روزانهٔ سرویس‌دهنده ندارد؛ سرعت، طول متن و ظرفیت به دستگاه شما بستگی دارد.',localAvailable:'چت محلی در دسترس است؛ ابزارهای امنیتی آنلاین در دسترس نیستند.',downloadNeeded:'برای چت محلی ابتدا مدل را دانلود کنید',readyDevice:'آماده روی این دستگاه',lightModel:'سبک‌تر · Qwen3 1.7B',strongModel:'قوی‌تر · Qwen3 4B',deviceUnsupported:'چت محلی به مرورگر سازگار با WebGPU و shader-f16 نیاز دارد. مرورگر سازگار و به‌روز را امتحان کنید؛ دانلود در این دستگاه در دسترس نیست.',downloadCancelled:'دانلود متوقف شد؛ از بخش مدل‌های روی دستگاه دوباره تلاش کنید.'});
Object.assign(copy.fa,{title:'چطور می‌تونم کمکت کنم؟',settings:'تنظیمات',disclaimer:'هوش مصنوعی ممکن است اشتباه کند؛ اطلاعات مهم را بررسی کن.',responseDetails:'جزئیات پاسخ',copy:'کپی پاسخ',copied:'کپی شد',technical:'اطلاعات فنی'});
Object.assign(copy.en,{title:'What can I help with?',settings:'Settings',disclaimer:'AI can make mistakes. Check important information.',responseDetails:'Response details',copy:'Copy response',copied:'Copied',technical:'Technical metadata'});
Object.assign(copy.en,{title:'What should we explore?',welcomeTitle:'More freedom. On your device.',welcomeInfo:"Download a model to chat without a provider's daily message quota. Choose a light or stronger model for your device, or continue without downloading.",chooseDownload:'Download',chooseModel:'Model',modelDownloads:'Download models…',localCompatibility:'Local downloads need a compatible browser and GPU. Try an updated browser with WebGPU support.'});
Object.assign(copy.fa,{title:'چه چیزی را کشف کنیم؟',welcomeTitle:'آزادانه‌تر، روی دستگاه خودت.',welcomeInfo:'برای گفت‌وگو بدون سقف پیام روزانهٔ سرویس‌دهنده، یک مدل سبک‌تر یا قوی‌تر دانلود کن؛ یا فعلاً بدون دانلود ادامه بده.',chooseDownload:'دانلود',chooseModel:'مدل',modelDownloads:'دانلود مدل‌ها…',localCompatibility:'دانلود محلی به مرورگر و پردازندهٔ گرافیکی سازگار نیاز دارد. مرورگر به‌روز با پشتیبانی WebGPU را امتحان کن.'});
Object.assign(copy.en,{thinking:'Thinking',readingFile:'Reading file',readingWebsite:'Reading website',checkingFile:'Checking file',typing:'Typing',connecting:'Connecting',preparing:'Preparing results',searching:'Searching the web',checking:'Checking',stopped:'Response stopped',stop:'Stop response'});
Object.assign(copy.fa,{thinking:'در حال فکر کردن',readingFile:'در حال خواندن فایل',readingWebsite:'در حال خواندن سایت',checkingFile:'در حال بررسی فایل',typing:'در حال نوشتن',connecting:'در حال اتصال',preparing:'در حال آماده‌سازی نتیجه',searching:'در حال جست‌وجوی وب',checking:'در حال بررسی',stopped:'پاسخ متوقف شد',stop:'توقف پاسخ'});
Object.assign(copy.en,{automaticWebPermission:'Allow automatic web search when a question needs current information. Only a short search query goes to the search provider.',webConsentTitle:'Allow automatic web search?',webConsentDescription:'When a question needs fresh information, MalGuard can send a short query from your message to Tavily. Your attachments and conversation history are not sent to search. You can turn this off in Privacy & data.',webAllow:'Allow automatic search',webContinueOffline:'Continue without web',webUnavailable:'No web sources were retrieved for this answer.',webNotUsed:'Answered without a web search.'});
Object.assign(copy.fa,{automaticWebPermission:'وقتی سؤال به اطلاعات روز نیاز دارد، جست‌وجوی خودکار مجاز باشد. فقط یک عبارت کوتاه برای جست‌وجو فرستاده می‌شود.',webConsentTitle:'جست‌وجوی خودکار وب مجاز باشد؟',webConsentDescription:'وقتی جواب به اطلاعات روز نیاز دارد، مالگارد می‌تواند عبارت کوتاهی از پیام را برای جست‌وجو به Tavily بفرستد؛ فایل‌ها و سابقهٔ گفتگو فرستاده نمی‌شوند. از تنظیمات حریم خصوصی می‌توانی این اجازه را پس بگیری.',webAllow:'اجازهٔ جست‌وجوی خودکار',webContinueOffline:'ادامه بدون وب',webUnavailable:'برای این پاسخ منبعی از وب دریافت نشد.',webNotUsed:'پاسخ بدون جست‌وجوی وب.'});
Object.assign(copy.en,{attachMenu:'Add files or tools',attachFile:'Upload a file',actionChat:'Chat',actionInspect:'Inspect file or link',actionWeb:'Search the web',inspectionPlaceholder:'Add a file, URL or hash to inspect…',webPlaceholder:'What would you like to search for?',autoCloud:'Auto',autoLocal:'Auto · on device'});
Object.assign(copy.fa,{attachMenu:'افزودن فایل یا ابزار',attachFile:'بارگذاری فایل',actionChat:'گفت‌وگو',actionInspect:'بررسی فایل یا لینک',actionWeb:'جست‌وجوی وب',inspectionPlaceholder:'فایل، لینک یا هش برای بررسی…',webPlaceholder:'چه چیزی را در وب جست‌وجو کنیم؟',autoCloud:'خودکار',autoLocal:'خودکار · روی دستگاه'});
Object.assign(copy.en,{respondedIn:'Responded in',stoppedAfter:'Stopped after',elapsedTime:'Time elapsed:'});
Object.assign(copy.fa,{respondedIn:'پاسخ در',stoppedAfter:'توقف پس از',elapsedTime:'زمان سپری‌شده:'});
Object.assign(copy.en,{desktopModels:'Desktop models',chatTab:'Chat',workspaceTab:'Workspace',workspaceTool:'Tool',workspaceModel:'Model',workspaceLight:'Light · Qwen3',workspaceStrong:'Strong · GPT-OSS 120B',fileSandbox:'File sandbox',urlSandbox:'Link sandbox',workspacePrivacy:'Only your request text is shared with the model; files and tool evidence are not.',isolationConsent:'I separately allow the selected file to run in an isolated sandbox or the selected link to receive a passive preview. These checks do not guarantee safety.',desktopChoose:'Choose an Ollama model',desktopGuide:'Install Ollama',close:'Close',desktopConnect:'Connect',desktopConnecting:'Connecting to Ollama…',desktopReady:'Connected. Installed models are available in the chat model picker.',desktopUnavailable:'Could not connect to Ollama. Start Ollama, install the selected model, and allow this site in its origin settings. Browser access may require local-network permission.',desktopMissing:'Connected, but this model is not installed. Run the command in your terminal, then connect again.',desktopFailed:'The desktop model could not complete its response. No cloud fallback was used.',desktopHardware:'Approximate model-file download; extra RAM/VRAM is needed for runtime and context. Large models may need workstation or server hardware.',desktopLocal:'Connect checks the local Ollama service only. This page never installs or downloads desktop models automatically.',workPlan:'Inspection plan · model text, not tool evidence',workPlanUnavailable:'The inspection plan is unavailable. Tool results remain below.',workspaceStatus:'Choose a tool and add a file, URL, hash or search request.',isolationMissing:'Allow isolated execution or passive preview separately before using the sandbox.',modeGroup:'Conversation mode',workspaceLabel:'Security workspace'});
Object.assign(copy.fa,{desktopModels:'مدل‌های دسکتاپ',chatTab:'گفت‌وگو',workspaceTab:'فضای کار',workspaceTool:'ابزار',workspaceModel:'مدل',workspaceLight:'سبک · Qwen3',workspaceStrong:'قوی · GPT-OSS 120B',fileSandbox:'محیط ایزولهٔ فایل',urlSandbox:'پیش‌نمایش ایزولهٔ لینک',workspacePrivacy:'فقط متن درخواست به مدل ارسال می‌شود؛ فایل و شواهد ابزارها ارسال نمی‌شوند.',isolationConsent:'جداگانه اجازه می‌دهم فایل انتخاب‌شده در محیط ایزوله اجرا شود یا لینک انتخاب‌شده پیش‌نمایش غیرفعال دریافت کند. این بررسی‌ها تضمین امنیت نیستند.',desktopChoose:'انتخاب مدل Ollama',desktopGuide:'نصب Ollama',close:'بستن',desktopConnect:'اتصال',desktopConnecting:'در حال اتصال به Ollama…',desktopReady:'متصل شد. مدل‌های نصب‌شده در انتخاب‌گر مدل گفت‌وگو در دسترس‌اند.',desktopUnavailable:'اتصال به Ollama برقرار نشد. Ollama را اجرا و مدل را نصب کنید و مبدأ این سایت را در تنظیمات آن مجاز کنید. مرورگر ممکن است مجوز شبکهٔ محلی بخواهد.',desktopMissing:'متصل شد، اما این مدل نصب نیست. دستور را در ترمینال اجرا کنید و دوباره متصل شوید.',desktopFailed:'پاسخ مدل دسکتاپ کامل نشد؛ به مدل ابری منتقل نشد.',desktopHardware:'حجم تقریبی فایل مدل است؛ برای اجرا و متن، RAM یا VRAM بیشتری لازم است. مدل‌های بزرگ ممکن است به سخت‌افزار ورک‌استیشن یا سرور نیاز داشته باشند.',desktopLocal:'اتصال فقط سرویس محلی Ollama را بررسی می‌کند. این صفحه مدل دسکتاپ را خودکار نصب یا دانلود نمی‌کند.',workPlan:'برنامهٔ بررسی · متن مدل، نه شواهد ابزار',workPlanUnavailable:'برنامهٔ بررسی در دسترس نیست؛ نتایج ابزارها در ادامه آمده‌اند.',workspaceStatus:'ابزار را انتخاب کنید و فایل، لینک، هش یا درخواست جست‌وجو را وارد کنید.',isolationMissing:'پیش از استفاده از محیط ایزوله، مجوز اجرای جداگانه یا پیش‌نمایش غیرفعال را بدهید.',modeGroup:'حالت گفت‌وگو',workspaceLabel:'فضای بررسی امنیتی'});
Object.assign(copy.en,{scope:'Only selected checks run. Isolated execution requires separate permission.',fileConsent:'Send the file to MalGuard for in-memory static analysis, or isolated execution only with its separate permission. Files are not stored or submitted to threat databases.',workspaceLight:'Light · Qwen3 30B',workspaceStrong:'Strong · GPT-OSS 120B'});
Object.assign(copy.fa,{scope:'فقط بررسی انتخاب‌شده انجام می‌شود. اجرای ایزوله مجوز جداگانه می‌خواهد.',fileConsent:'ارسال فایل به MalGuard برای تحلیل ایستا در حافظه؛ اجرای ایزوله فقط با مجوز جداگانه. فایل ذخیره یا به پایگاه تهدید ارسال نمی‌شود.',workspaceLight:'سبک · Qwen3 30B',workspaceStrong:'قوی · GPT-OSS 120B'});
function setProjectOpen(value){if(!value)builder.stop();projectOpen=value;renderStatus();}
Object.assign(copy.en,{retention:'Guests: chats stay on this page. Signed-in chats are saved only when account storage is connected. Files and project files are not synchronized. No finding guarantees safety.'});
Object.assign(copy.fa,{retention:'گفت‌وگوی مهمان فقط در همین صفحه است. گفت‌وگوی حساب فقط پس از اتصال ذخیره می‌شود. فایل‌ها و پروژه همگام نمی‌شوند؛ نتیجه تضمین امنیت نیست.'});
Object.assign(copy.en,{navChat:'Chat',navCode:'Code',navWork:'Work',navChatHint:'Ask, write, and explore',navCodeHint:'Build, debug, and preview',navWorkHint:'Inspect files, links, and threats'});
Object.assign(copy.fa,{navChat:'گفت‌وگو',navCode:'کد',navWork:'کار',navChatHint:'بپرس، بنویس و کشف کن',navCodeHint:'بساز، رفع اشکال کن و پیش‌نمایش بگیر',navWorkHint:'بررسی فایل، لینک و تهدیدها'});
Object.assign(copy.en,{workSurfaceNote:'Choose an inspection tool. Findings show the evidence and its limits.',workLocalTools:'On-device tools',workLocalLink:'Link structure',workLocalFile:'File fingerprint'});
Object.assign(copy.fa,{workSurfaceNote:'یه ابزار انتخاب کن؛ نتیجه، شواهد و محدودیت‌های بررسی رو نشون می‌ده.',workLocalTools:'ابزارهای روی دستگاه',workLocalLink:'ساختار لینک',workLocalFile:'اثر انگشت فایل'});
Object.assign(copy.en,{thinkingToggle:'Thinking',thinkingActive:'Deep reasoning enabled (more quota)',thinkingInactive:'Enable deeper reasoning (may use more quota)',thinkingUnavailable:'Thinking requires an available reasoning model for this section'});
Object.assign(copy.fa,{thinkingToggle:'تفکر',thinkingActive:'تفکر عمیق فعال (مصرف سهمیه بیشتر)',thinkingInactive:'فعال‌سازی تفکر عمیق (مصرف سهمیه بیشتر)',thinkingUnavailable:'برای این بخش مدل استدلالی فعال در دسترس نیست'});
function switchMode(next,{carryDraft=false}={}){
 if(next!==activeMode)weatherContinuation=undefined;
 if(busy||!['chat','worker','build'].includes(next)){$('mode').value=activeMode;return;}
 if(next===activeMode){$('mode-picker').open=false;$('mode').value=next;renderStatus();return;}
 thinkingEnabled=false; // Explicit opt-in per mode, never carry Code reasoning into Chat.
 const previous=conversations[activeMode];previous.draft=$('message').value;previous.model=$('model').value;
 if(activeMode==='build')builder.stop();
 if(next!=='chat'&&mediaAction!=='off')clearMediaDraft();
 activeMode=next;history=conversations[next].history;modelHistory=conversations[next].modelHistory;
 $('mode').value=next;$('message').value=carryDraft?previous.draft:conversations[next].draft;
 if(next!=='worker'){$('tool').value='auto';$('remove-file').click();$('model').value=conversations[next].model||(next==='build'?CF_DEFAULTS.code:CF_DEFAULTS.chat);}
 else $('tool').value=$('workspace-tool').value;
 $('isolation-consent').checked=false;$('mode-picker').open=false;closeAttach();translate();resizeComposerInput();
}
Object.assign(copy.en,{downloadEntry:'↓ Download models · choose for your device',downloadHubInfo:'Choose where the model should run. Opening this guide does not download anything.',browserRoute:'In this browser',browserRouteInfo:'Two small models · ~985 MB or ~2.3 GB · compatible WebGPU required',desktopRoute:'On your computer with Ollama',desktopRouteInfo:'Six larger models · ~5.2–404 GB · installation guide and commands',desktopSteps:'1. Install Ollama. 2. Run the download command below in your terminal. 3. Allow this site and restart Ollama, as explained below. 4. Press Connect, close this window and choose the installed model in Chat.',desktopSetup:'Site connection settings',copyCommand:'Copy download command',commandCopied:'Download command copied'});
Object.assign(copy.fa,{downloadEntry:'↓ دانلود مدل‌ها · انتخاب مناسب دستگاهت',downloadHubInfo:'انتخاب کن مدل کجا اجرا شود. باز کردن این راهنما چیزی دانلود نمی‌کند.',browserRoute:'داخل همین مرورگر',browserRouteInfo:'دو مدل کم‌حجم · حدود ۹۸۵ مگابایت یا ۲٫۳ گیگابایت · نیازمند WebGPU سازگار',desktopRoute:'روی کامپیوتر با Ollama',desktopRouteInfo:'شش مدل بزرگ‌تر · حدود ۵٫۲ تا ۴۰۴ گیگابایت · همراه راهنما و دستور نصب',desktopSteps:'۱. Ollama را نصب کن. ۲. دستور دانلود زیر را در ترمینال اجرا کن. ۳. طبق توضیح پایین، دسترسی سایت را تنظیم و Ollama را دوباره اجرا کن. ۴. «اتصال» را بزن، این پنجره را ببند و مدل نصب‌شده را در چت انتخاب کن.',desktopSetup:'تنظیم دسترسی سایت',copyCommand:'کپی دستور دانلود',commandCopied:'دستور دانلود کپی شد'});
Object.assign(copy.en,{modelDownloadTipTitle:'Need a stronger answer?',modelDownloadTipText:'Auto balances speed and depth. If a reply feels too shallow, try a stronger model from the Chat or Code picker before downloading anything. Heavier local models need more memory.',modelDownloadTipLink:'How to choose a model'});
Object.assign(copy.fa,{modelDownloadTipTitle:'جواب دقیق‌تری می‌خوای؟',modelDownloadTipText:'Auto بین سرعت و عمق پاسخ انتخاب می‌کنه. اگر جواب سطحی بود، قبل از دانلود از منوی حالت چت یا کد یک مدل قوی‌تر انتخاب کن. مدل‌های سنگین‌ترِ محلی حافظهٔ بیشتری می‌خوان.',modelDownloadTipLink:'راهنمای انتخاب مدل'});
Object.assign(copy.en,{desktopDownloadDirect:'Download to this computer',desktopDownloadConfirmTitle:'Download a large local model?',desktopCancelDownload:'Cancel download'});
Object.assign(copy.fa,{desktopDownloadDirect:'دانلود روی همین کامپیوتر',desktopDownloadConfirmTitle:'دانلود مدل بزرگ روی کامپیوتر؟',desktopCancelDownload:'لغو دانلود'});
Object.assign(copy.en,{freeFallbackConsent:'If the selected provider fails, I permit sending this conversation to a free OpenRouter model, or to Groq/Gemini only if MalGuard has separately verified their free tier. Independent limits apply, my MalGuard allowance still applies, and paid fallback is disabled.'});
Object.assign(copy.fa,{freeFallbackConsent:'اگر سرویس مدل قطع شد، اجازه می‌دم متن همین گفت‌وگو به مدل رایگان OpenRouter یا فقط در صورت تأیید رایگان‌بودن حساب، به Groq/Gemini فرستاده بشه. سهمیه هر سرویس مستقل و سهمیه MalGuard همچنان معتبره؛ مدل پولی خودکار مجاز نیست.'});
const desktopDescriptions={
 native_qwen8:{fa:['برای گفت‌وگوی روزمره، نوشتن و کمک به کدنویسی؛ کم‌حجم‌ترین گزینهٔ دسکتاپ این فهرست.','۵٫۲ گیگابایت فقط وزن مدل است؛ برای اجرا و متن، RAM/VRAM آزاد بیشتری لازم است. از این گزینه برای شروع مدل‌های دسکتاپ استفاده کن.'],en:['Everyday chat, writing and coding help; the smallest desktop option in this list.','The 5.2 GB weights need additional free RAM/VRAM for runtime and context. A starting point for desktop models.']},
 native_qwen32:{fa:['برای نوشتن، تحلیل متن و کمک به برنامه‌نویسی با مدل بزرگ‌تر از Qwen3 8B.','حدود ۲۰ گیگابایت وزن مدل، به‌علاوهٔ حافظهٔ اجرا و متن؛ مناسب دستگاه‌های پرحافظه.'],en:['Writing, text analysis and programming help with a larger model than Qwen3 8B.','About 20 GB of weights plus runtime/context memory; intended for high-memory devices.']},
 native_gpt20:{fa:['برای استدلال، برنامه‌نویسی و پاسخ‌های ساختارمند؛ گزینهٔ کم‌حجم‌تر خانوادهٔ GPT‑OSS.','طبق راهنمای سازنده، در بعضی پیکربندی‌ها با ۱۶ گیگابایت حافظه اجرا می‌شود؛ حافظهٔ آزاد، متن و سرعت دستگاه همچنان مهم‌اند.'],en:['Reasoning, programming and structured answers; the smaller GPT-OSS option.','The official guide reports operation with as little as 16 GB memory in some setups; free memory, context and speed still matter.']},
 native_gpt120:{fa:['برای مسائل پیچیده‌تر، استدلال و کدنویسی؛ مناسب سخت‌افزار حرفه‌ای.','حدود ۶۵ گیگابایت دانلود؛ راهنمای رسمی نمونهٔ اجرای آن روی GPU با ۸۰ گیگابایت حافظه را ذکر می‌کند. لپ‌تاپ معمولی گزینهٔ مناسبی نیست.'],en:['Complex questions, reasoning and programming on professional hardware.','About 65 GB to download; the official guide describes fitting it on an 80 GB GPU. Ordinary laptops are a poor fit.']},
 native_qwen235:{fa:['مدل بزرگ خانوادهٔ Qwen3 برای نوشتن، استدلال، ریاضی و برنامه‌نویسی.','حدود ۱۴۲ گیگابایت وزن، به‌علاوهٔ حافظهٔ اجرا؛ مناسب ورک‌استیشن یا سرور پرحافظه. MoE بودن، نیاز به نگهداری وزن‌ها را حذف نمی‌کند.'],en:['A large Qwen3 model for writing, reasoning, mathematics and programming.','About 142 GB of weights plus runtime memory; intended for high-memory workstations or servers. MoE does not remove weight-storage requirements.']},
 native_deepseek671:{fa:['مدل بسیار بزرگ با تمرکز بر استدلال، ریاضی و حل مسائل برنامه‌نویسی؛ انتخاب تخصصی برای دستگاه‌های بسیار پرقدرت.','حدود ۴۰۴ گیگابایت وزن، به‌علاوهٔ حافظهٔ اجرا و متن؛ به زیرساخت بسیار پرحافظه نیاز دارد و برای کامپیوتر معمولی پیشنهاد نمی‌شود.'],en:['A very large reasoning model for mathematics and programming problems; a specialist option for powerful systems.','About 404 GB of weights plus runtime/context memory; requires very high-memory infrastructure and is unsuitable for ordinary computers.']}
};
function desktopAssessment(){
 return assessDesktopModel(desktopModels[$('desktop-model').value],desktopDevice,{
  ramGB:$('desktop-ram-gb').value,freeDiskGB:$('desktop-free-gb').value,gpuGB:$('desktop-gpu-gb').value
 });
}
function updateDesktopInfo(){
 const model=desktopModels[$('desktop-model').value];if(!model)return;const description=desktopDescriptions[model.id][locale];$('desktop-use-case').textContent=description[0];$('desktop-memory').textContent=description[1];
 $('desktop-model-info').textContent=`~${model.downloadGB} GB · `+(locale==='fa'?'با دکمه دانلود، مدل مستقیماً روی کامپیوتر دارای Ollama دریافت می‌شود؛ این سایت Ollama را نصب نمی‌کند.':'The Download button pulls model files directly to the computer running Ollama; this site does not install Ollama.');
 $('copy-desktop-command').textContent=t('copyCommand');
 $('desktop-command').textContent=model.command;
 $('desktop-origin').textContent=locale==='fa'?'پس از نصب Ollama، متغیر OLLAMA_ORIGINS را برابر https://malguard.site قرار دهید و Ollama را دوباره اجرا کنید. اتصال فقط به 127.0.0.1:11434 است. مدل محلی سقف روزانهٔ سرویس‌دهنده ندارد؛ سرعت و ظرفیت به دستگاه بستگی دارد.':'After installing Ollama, set OLLAMA_ORIGINS=https://malguard.site and restart Ollama. Keep it bound to 127.0.0.1:11434. Local chat has no provider daily quota; speed and capacity depend on the device.';
 const source=$('desktop-source');source.href=model.source;source.textContent=locale==='fa'?'صفحهٔ رسمی مدل و نیازهای اجرا':'Official model page and requirements';
 $('desktop-ram-label').textContent=locale==='fa'?'RAM نصب‌شده (گیگابایت)':'Installed RAM (GB)';
 $('desktop-free-label').textContent=locale==='fa'?'فضای خالی دیسک (گیگابایت)':'Free disk space (GB)';
 $('desktop-gpu-label').textContent=locale==='fa'?'حافظهٔ اختصاصی کارت گرافیک (گیگابایت، اختیاری)':'Dedicated GPU VRAM (GB, optional)';
 const check=desktopAssessment(),status=$('desktop-compat-state');status.dataset.status=check.status;
 const fa=locale==='fa';
 if(check.reason==='mobile')status.textContent=fa?'برای گوشی و تبلت در دسترس نیست. دو مدل سبک داخل مرورگر را انتخاب کن یا این صفحه را روی کامپیوتر دارای Ollama باز کن.':'Not available on phones or tablets. Use one of the two small browser models, or open this page on a computer with Ollama.';
 else if(check.reason==='device_unknown')status.textContent=fa?'نوع دستگاه قابل تأیید نیست؛ دانلود Ollama فقط از مرورگر دسکتاپ پشتیبانی می‌شود.':'Device type is unknown; Ollama download requires a desktop browser.';
 else if(check.reason==='specs_required')status.textContent=fa?'برای بررسی تقریبی سازگاری، RAM نصب‌شده و فضای خالی دیسک را وارد کن. اطلاعات فقط داخل همین صفحه استفاده می‌شوند.':'Enter installed RAM and free disk space for an approximate compatibility check. These values stay on this page.';
 else if(check.reason==='disk')status.textContent=fa?`برای این دستگاه در دسترس نیست: حداقل حدود ${check.diskRequiredGB} گیگابایت فضای خالی برای دریافت و حاشیهٔ ایمنی لازم است.`:`Unavailable with the supplied storage: at least about ${check.diskRequiredGB} GB free disk is needed for the model and a safety margin.`;
 else if(check.reason==='memory_recommendation')status.textContent=fa?`برای این پیکربندی پیشنهاد نمی‌شود: هدف محافظه‌کارانه حدود ${check.memoryTargetGB} گیگابایت RAM یا VRAM است. این حد قطعی Ollama نیست؛ حافظهٔ GPU را هم می‌توانی وارد کنی.`:`Not recommended for these specs: a conservative target is about ${check.memoryTargetGB} GB RAM or dedicated VRAM. This is not an Ollama hard minimum; you can enter GPU memory too.`;
 else if(check.status==='eligible')status.textContent=fa?`بررسی اولیه قابل قبول است (حدود ${check.diskRequiredGB} GB فضای خالی و ${check.memoryTargetGB} GB هدف حافظه). اجرا قطعی نیست؛ تأیید دانلود و آزمون Ollama همچنان لازم است.`:`Initial screening passed (~${check.diskRequiredGB} GB free disk and ${check.memoryTargetGB} GB memory target). This does not guarantee execution; Ollama must still verify the model.`;
 else status.textContent=fa?'امکان بررسی این مدل وجود ندارد.':'This model cannot be assessed.';
 $('desktop-download').disabled=busy||desktopConnecting||desktopDownloading||check.status!=='eligible';
 $('copy-desktop-command').disabled=check.status!=='eligible';
}
function openDesktopModels(){if(busy)return;$('settings-panel').open=false;updateDesktopInfo();if(!$('desktop-models').open)$('desktop-models').showModal();}
async function downloadDesktop(){
 if(busy||desktopConnecting||desktopDownloading)return;
 const chosen=$('desktop-model').value,model=desktopModels[chosen];if(!model||desktopAssessment().status!=='eligible')return;
 const approval=$('desktop-download-confirm');
 $('desktop-download-warning').textContent=locale==='fa'
   ?`دانلود ${model.label} حدود ${model.downloadGB} گیگابایت فضا و اینترنت مصرف می‌کند. دانلود فقط روی همین کامپیوتر که Ollama روی آن نصب و اجرا شده انجام می‌شود، نه روی سرور MalGuard. برای اجرای مدل به RAM/VRAM اضافی نیاز است و دانلود تضمین نمی‌کند دستگاه توان اجرا داشته باشد. تأیید می‌کنی؟`
   :`${model.label} downloads about ${model.downloadGB} GB to the computer running Ollama, not to MalGuard servers. Extra disk space and RAM/VRAM are required; downloading does not guarantee this computer can run it. Continue?`;
 approval.returnValue='cancel';approval.showModal();
 const confirmed=await new Promise(resolve=>approval.addEventListener('close',()=>resolve(approval.returnValue==='download'),{once:true}));
 if(!confirmed||$('desktop-model').value!==chosen||desktopAssessment().status!=='eligible')return;
 const controller=new AbortController();desktopDownloadController=controller;desktopDownloading=true;
 const progress=$('desktop-download-progress'),section=$('desktop-download-progress-container');
 section.hidden=false;progress.removeAttribute('value');
 $('desktop-progress-label').textContent=locale==='fa'?'در حال اتصال به Ollama…':'Connecting to Ollama…';
 $('desktop-status').textContent='';
 $('desktop-download').disabled=true;$('desktop-connect').disabled=true;$('desktop-model').disabled=true;
 let successful=false;
 try{
  if(!desktopChat.availability.available)await desktopChat.connect({signal:controller.signal});
  await desktopChat.download({model:chosen,signal:controller.signal,onProgress:state=>{
   if(controller.signal.aborted)return;
   if(state.finished){progress.value=100;$('desktop-progress-label').textContent=locale==='fa'?'دانلود تمام شد؛ بررسی نصب…':'Download finished; checking installed model…';return;}
   if(state.progress===null)progress.removeAttribute('value');else progress.value=state.progress;
   const label=state.status.startsWith('pulling ')?locale==='fa'?'دریافت بخش مدل':'Downloading model layer':state.status;
   const units=state.completed!==null?` · ${(state.completed/1e9).toFixed(2)} / ${(state.total/1e9).toFixed(2)} GB`:'';
   $('desktop-progress-label').textContent=label+(state.progress!==null?` · ${state.progress}%`:'')+units;
  }});
  successful=true;progress.value=100;
  $('desktop-status').textContent=locale==='fa'?'مدل با موفقیت روی همین کامپیوتر نصب و تأیید شد.':'Model downloaded and verified on this computer.';
  if(activeMode==='chat'){modelChosen=true;renderStatus();$('model').value=chosen;lastSelectedModel=chosen;}
 }catch(error){
  const stopped=controller.signal.aborted||error?.name==='AbortError';
  $('desktop-status').textContent=stopped
    ?(locale==='fa'?'دانلود متوقف شد؛ اگر Ollama از ادامه دانلود پشتیبانی کند، دفعه بعد از همان‌جا ادامه می‌دهد.':'Download cancelled; Ollama may resume a partial download next time.')
    :error?.message==='desktop_unavailable'
      ?(locale==='fa'?'Ollama روی همین کامپیوتر پیدا نشد. اول نصب و اجراش کن و دسترسی این سایت را مجاز کن.':'Ollama is not reachable on this computer. Install/run it and allow this site origin.')
      :(locale==='fa'?'دانلود کامل یا نصب مدل تأیید نشد. اتصال، فضای ذخیره‌سازی و Ollama را بررسی کن.':'Download or installation could not be verified. Check Ollama, disk space and connectivity.');
 }finally{
  desktopDownloading=false;desktopDownloadController=undefined;$('desktop-download').disabled=busy;$('desktop-connect').disabled=busy;$('desktop-model').disabled=false;
  if(!successful)section.hidden=true;
  renderStatus();
 }
}
async function connectDesktop(){
 if(busy||desktopConnecting||desktopDownloading)return;desktopConnecting=true;$('desktop-status').textContent=t('desktopConnecting');renderStatus();
 try{const state=await desktopChat.connect();$('desktop-status').textContent=t(state.installedIDs.includes($('desktop-model').value)?'desktopReady':'desktopMissing');if(state.installedIDs.includes($('desktop-model').value)&&activeMode==='chat'){modelChosen=true;renderStatus();$('model').value=$('desktop-model').value;lastSelectedModel=$('model').value;}}
 catch{$('desktop-status').textContent=t('desktopUnavailable');}
 finally{desktopConnecting=false;renderStatus();}
}
async function runDesktop(model,message){
 const turn=beginTurn('thinking');history.push({bubble:message});$('conversation').append(el('div',message,'bubble'));
 try{
  const generated=await deviceWebReply(message,message,turn,(prompt,toolPolicy)=>desktopChat.respond({model,message:prompt,toolPolicy,locale:replyLanguage(message,locale,modelHistory),history:modelHistory.slice(-8),signal:turn.controller.signal}));
  await presentResponse({generated},turn);modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:generated.text.slice(0,2000)});modelHistory.splice(0,Math.max(0,modelHistory.length-8));if($('message').value.trim()===message)$('message').value='';}
 catch(error){if(turn.controller.signal.aborted)stopped(turn);else showError(error?.code==='web_search_unavailable'?{error:error.code}:'desktopFailed');}finally{endTurn(turn);}
}
Object.assign(copy.en,{hideProject:'Back to conversation',buildIntroTitle:'What shall we build?',showProject:'Files and preview',buildStartHint:'Talk through an idea, then say “build it”. I will create project files and run the web preview.',autoBuild:'Apply and preview explicit build requests automatically, with Undo.',buildTab:'Build and code',projectTitle:'My project',chatChoice:'Questions and conversation',workChoice:'File, link and web tools',buildChoice:'Edit files, preview and export',buildHint:'Talk or plan here, then ask me to build. Review the proposed code, apply it to files, then run the preview.',exportProject:'Download ZIP',projectFile:'Project file',newFile:'New file',addFile:'Add file',importCode:'Import files',undoProject:'Undo apply',codeEditor:'Code editor',projectPreview:'Project preview',runPreview:'Run preview',stopPreview:'Stop preview',previewOutput:'Preview output',previewEmpty:'Run preview to see your project.',shareCode:'Include the currently selected file in my next model request.',buildLimit:'Files stay in page memory; export before leaving. Local HTML/CSS/JS preview has no network access. Run backend code and packages in your own development environment after export.',buildPlaceholder:'Describe what to build or change…',buildTooLarge:'This request and shared file exceed the coding model input budget. Shorten the request or share a smaller file.',buildNoModel:'Choose an enabled coding model or connect an installed desktop model.',buildUnstructured:'The model returned a text answer. No project files were changed; ask for a smaller, complete file proposal.'});
Object.assign(copy.fa,{hideProject:'برگشت به گفت‌وگو',buildIntroTitle:'چه چیزی بسازیم؟',showProject:'فایل‌ها و پیش‌نمایش',buildStartHint:'ایده‌ات را بگو، درباره‌اش گفت‌وگو کن و بعد بگو «حالا بسازش». فایل‌های پروژه و پیش‌نمایش همین‌جا ساخته می‌شوند.',autoBuild:'درخواست صریح ساخت را خودکار در فایل‌ها اعمال و پیش‌نمایش را اجرا کن؛ قابل برگرداندن.',buildTab:'ساخت و کدنویسی',projectTitle:'پروژهٔ من',chatChoice:'پرسش و گفت‌وگوی روزمره',workChoice:'ابزارهای فایل، لینک و سرچ وب',buildChoice:'ویرایش فایل، پیش‌نمایش و خروجی پروژه',buildHint:'در گفت‌وگو بگو چه بسازیم؛ کد پیشنهادی را بررسی کن، در فایل‌ها اعمال کن و پیش‌نمایش را اجرا کن.',exportProject:'دانلود ZIP پروژه',projectFile:'فایل پروژه',newFile:'فایل جدید',addFile:'افزودن فایل',importCode:'وارد کردن فایل',undoProject:'برگرداندن',codeEditor:'ویرایشگر کد',projectPreview:'پیش‌نمایش پروژه',runPreview:'اجرای پیش‌نمایش',stopPreview:'توقف',previewOutput:'خروجی پیش‌نمایش',previewEmpty:'برای دیدن نتیجه، پیش‌نمایش را اجرا کن.',shareCode:'برای اصلاح دقیق، فایل انتخاب‌شده را به درخواست بعدی پیوست کن.',buildLimit:'فایل‌ها در حافظهٔ صفحه‌اند؛ قبل از خروج دانلود کن. پیش‌نمایش HTML/CSS/JS بدون دسترسی شبکه اجرا می‌شود. کد بک‌اند و بسته‌ها را پس از دانلود در محیط توسعهٔ خودت اجرا کن.',buildPlaceholder:'بگو چه بسازیم یا کدام بخش را تغییر بدهیم…',buildTooLarge:'درخواست و کد پیوست از ظرفیت ورودی این مسیر مدل بیشتر است؛ متن درخواست یا فایل را کوتاه‌تر کن.',buildNoModel:'یک مدل کدنویسی فعال انتخاب کن یا مدل نصب‌شدهٔ دسکتاپ را متصل کن.',buildUnstructured:'مدل پاسخ متنی داده است؛ فایل‌های پروژه تغییر نکردند. یک پیشنهاد کوچک‌تر با فایل کامل بخواه.'});
function updateElapsed(turn){
 const text=formatElapsed(turn.elapsedMs??performance.now()-turn.startedAt,locale);
 if($('activity-elapsed').textContent!==text){const node=$('activity-elapsed'),previous=node.textContent;node.textContent=text;if(previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches)node.animate([{opacity:.45,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],{duration:160,easing:'ease-out'});}
}
function freezeElapsed(turn){
 clearInterval(turn.elapsedTimer);
 turn.elapsedMs??=performance.now()-turn.startedAt;
}
function timingText(timing){return `${t(timing.label)} ${formatElapsed(timing.elapsedMs,locale,true)}`;}
function renderTiming(timing){
 const node=el('p',timingText(timing),'response-duration');
 node.dataset.elapsedMs=timing.elapsedMs;node.dataset.label=timing.label;
 $('conversation').append(node);
}
function activityLabel(key,detail){
 if(key==='running')return detail.map(id=>id==='chat'?t('thinking'):id==='ai_web'?t('searching'):id==='game_scam_guard'?t('readingWebsite'):id==='gta_guard'?t('checkingFile'):`${t('checking')} · ${names[id]}`).join(' · ');
 return detail?`${t(key)} · ${detail}`:t(key);
}
function setActivity(key,detail=''){
 if(activeTurn?.controller.signal.aborted)return;
 if(activeTurn)activeTurn.stage={key,detail};
 const label=activityLabel(key,detail);
 if($('activity').dataset.label===label)return;
 $('activity').dataset.label=label;$('activity').hidden=false;
 // Keep a visible character across stage changes; announce each stage only once.
 $('activity-label').textContent=label;
 $('activity-announcement').textContent=label;
}
function showRunningActivity(turn){
 const work=[...(turn.modelStarted?['chat']:[]),...turn.tools];
 setActivity(work.length?'running':'preparing',work.length?work:'');
}
function beginTurn(stage,{recordTiming=true}={}){
 busy=true;closeAttach();const turn={controller:new AbortController(),tools:new Set(),partial:false,startedAt:performance.now(),recordTiming};activeTurn=turn;
 updateElapsed(turn);turn.elapsedTimer=setInterval(()=>updateElapsed(turn),250);
 $('conversation').setAttribute('aria-busy','true');renderStatus();setActivity(stage);return turn;
}
function endTurn(turn){
 freezeElapsed(turn);
 if(activeTurn!==turn)return;
 if(turn.recordTiming){const timing={elapsedMs:turn.elapsedMs,label:turn.controller.signal.aborted?'stoppedAfter':turn.completed?'respondedIn':'elapsedTime'};history.push({timing});renderTiming(timing);}
 $('activity').hidden=true;delete $('activity').dataset.label;
 activeTurn=undefined;busy=false;library.capture();$('conversation').setAttribute('aria-busy','false');resizeComposerInput();renderStatus();
}
function stopTurn(){
 if(!activeTurn||activeTurn.controller.signal.aborted)return;
 freezeElapsed(activeTurn);
 activeTurn.controller.abort(new DOMException('Stopped by user','AbortError'));localChat.stop();desktopChat.stop();$('activity').hidden=true;renderStatus();
}
function stopped(turn){
 if(turn.partial)return;
 const response={message:t('stopped'),interrupted:true};history.push({response});renderResponse(response,false);
}
function followReply(update){
 if(activeMode==='build'&&projectOpen&&matchMedia('(min-width:901px)').matches){const log=$('conversation'),follow=log.scrollTop+log.clientHeight>=log.scrollHeight-120;update();if(follow)log.scrollTop=log.scrollHeight;return;}
 const follow=innerHeight+scrollY>=document.documentElement.scrollHeight-160;
 update();if(follow)scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
}
async function presentResponse(response,turn){
 turn.controller.signal.throwIfAborted();
 if(response.buildProposal||!response.generated){if(response.buildProposal)followReply(()=>renderResponse(response));else renderResponse(response);turn.completed=!response.error;return;}
 const display={...response,generated:{...response.generated,text:''}},card=renderResponse(display,false),answer=card.querySelector('.answer'),actions=card.querySelector('.response-actions');
 card.classList.add('is-typing');actions.hidden=true;setActivity('typing');
 try{
  await typeText(response.generated.text,text=>followReply(()=>{display.generated.text=text;renderRichText(answer,text,locale);}),{signal:turn.controller.signal});
  turn.completed=true;
 }finally{
  card.classList.remove('is-typing');actions.hidden=false;
  if(display.generated.text){
   renderRichText(answer,display.generated.text,locale);
   attachResearchCitations(answer,display.generated.webSearch,locale);
   display.interrupted=turn.controller.signal.aborted;
   if(display.interrupted){turn.partial=true;card.append(el('p',t('stopped'),'reply-stopped'));}
   history.push({response:display});
  }else card.remove();
 }
}
function el(tag,value,className){const node=document.createElement(tag);if(value!==undefined)node.textContent=value;if(className)node.className=className;return node;}
function responseIcon(kind){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [name,value]of Object.entries({width:'16',height:'16',viewBox:'0 0 24 24',fill:'none','aria-hidden':'true'}))svg.setAttribute(name,value);
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',kind==='copy'?'M9 9h11v11H9zM15 9V4H4v11h5':'M5 12h.01M12 12h.01M19 12h.01');
 path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width',kind==='copy'?'1.5':'3');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);return svg;
}
function translate(){
 localizeLocationControls();
 navigation.language(locale);
 account.refresh();
 document.documentElement.lang=locale;document.documentElement.dir=locale==='fa'?'rtl':'ltr';$('language').textContent=locale==='fa'?'English':'فارسی';
 document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=t(n.dataset.i18n));$('message').placeholder=t($('tool').value==='ai_web'?'webPlaceholder':$('mode').value==='worker'?'inspectionPlaceholder':'placeholder');$('conversation').ariaLabel=locale==='fa'?'گفت‌وگو':'Conversation';renderStatus();$('mode-hint').textContent=t($('mode').value==='chat'?'chatHint':'workerHint');
 if(activeTurn){
  updateElapsed(activeTurn);const {key,detail}=activeTurn.stage;setActivity(key,detail);
  for(const node of document.querySelectorAll('.response-duration'))node.textContent=timingText({elapsedMs:Number(node.dataset.elapsedMs),label:node.dataset.label});
  return;
 }
 $('conversation').replaceChildren();
 for(const item of history){if(item.response)renderResponse(item.response,false);else if(item.error)showError(item.error,false);else if(item.timing)renderTiming(item.timing);else $('conversation').append(el('div',item.bubble,'bubble'));}
}
const DESKTOP_MODEL_MODES=Object.freeze({native_qwen8:'chat',native_gpt20:'chat',native_qwen32:'work',native_qwen235:'work',native_deepseek671:'work',native_gpt120:'code'});
function resizeComposerInput(){
 const field=$('message');
 field.style.height='auto';
 field.style.height=Math.min(field.scrollHeight,185)+'px';
}
function refreshComposerInputState(){
 const hasMessage=Boolean($('message').value.trim());
 const hasWorkFile=activeMode==='worker'&&Boolean($('file').files?.[0]);
 const hasMediaImage=activeMode==='chat'&&mediaAction==='analyze'&&Boolean(mediaFile);
 const ready=$('send').dataset.modelReady==='true';
 $('send').disabled=activeTurn?activeTurn.controller.signal.aborted:busy||!ready||!(hasMessage||hasWorkFile||hasMediaImage);
}
function updateModelSelectIfChanged(select,choices){
 const current=[...select.options];
 const same=current.length===choices.length&&choices.every((entry,i)=>current[i].value===entry.value&&current[i].textContent===entry.label&&current[i].disabled===entry.disabled);
 if(same)return false;
 const fragment=document.createDocumentFragment();
 for(const entry of choices){
  const option=el('option',entry.label);
  option.value=entry.value;option.disabled=entry.disabled;
  if(entry.isNew)option.classList.add('mg-new-option');
  fragment.append(option);
 }
 select.replaceChildren(fragment);
 return true;
}
function renderStatus(){
 $('account').disabled=busy;
 // Catalog fetch errors must remain actionable even when the separate legacy status API is healthy.
 $('cloud-alert').hidden=!(cfCatalogError||(!service&&!serviceLoading&&!cfModels.some(m=>m.available)));
 $('tools').replaceChildren();
 for(const [id,name]of Object.entries(names)){
  if(id==='ai_web')continue;
  const state=service?.tools?.[id]?.state||'disabled',row=el('div',undefined,'tool-card');row.dataset.tool=id;row.append(el('strong',name),el('span',t(state),state==='available'?'available':''));$('tools').append(row);
  const option=$('tool').querySelector(`[value="${id}"]`);if(option)option.disabled=state==='disabled';const workspaceOption=$('workspace-tool').querySelector(`[value="${id}"]`);if(workspaceOption)workspaceOption.disabled=state==='disabled';
 }
 const ready=activeMode==='worker'?service?.enabled===true||cfModels.some(m=>m.available&&m.mode==='work'):service?.enabled===true||cfModels.some(m=>m.available&&m.mode===(activeMode==='build'?'code':'chat'))||localReady||desktopChat.availability.installedIDs.length>0;
 $('send').dataset.modelReady=String(ready||(activeMode==='chat'&&mediaAction==='analyze'&&mediaCaps.analyze)||(activeMode==='chat'&&mediaAction==='generate'&&mediaCaps.generate));
 refreshComposerInputState();
 $('send').dataset.state=activeTurn?'stop':'send';$('send-arrow').toggleAttribute('hidden',!!activeTurn);$('send-stop').toggleAttribute('hidden',!activeTurn);
 $('send').ariaLabel=t(activeTurn?'stop':'send');$('send').title=t(activeTurn?'stop':'send');$('send-label').textContent=t(activeTurn?'stop':'send');
 for(const id of ['clear','mode','tool','file','remove-file','remove-models','attach-toggle','attach-file','attach-chat','attach-inspect','chat-tab','workspace-tab','build-tab','workspace-tool','workspace-model','isolation-consent','open-downloads'])$(id).disabled=busy;
 $('connection').textContent=!service?(localReady?t('localAvailable'):t('offline')):!ready?t('serviceDisabled'):'';
 const selectedId=$('model').value;
 const cfMode=activeMode==='build'?'code':activeMode==='worker'?'work':'chat';
 const cfAvailable=cfModels.filter(m=>m.available&&m.mode===cfMode);
 // Show only models that the Vercel gateway actually offers.
 const cfChoices=cfModels.filter(m=>m.available&&m.mode===cfMode);
 const models=[
  ...cfChoices.map(m=>({...m,state:m.available?'configured':'disabled',label:m.label+(m.available?'':' · unavailable')})),
  ...(cfMode==='chat'?Object.values(localModels).map(m=>({...m,state:localReady?'configured':'disabled'})):[]),
  ...Object.values(desktopModels).filter(m=>DESKTOP_MODEL_MODES[m.id]===cfMode).map(m=>({...m,label:m.label+' · Ollama',state:desktopChat.availability.installedIDs.includes(m.id)?'configured':'disabled'}))
 ];
 if(models.length){
  const choices=[{value:'',label:t('chooseModel'),disabled:true}];
  for(const m of models){
   const label=m.id==='local_fast'?t('lightModel'):m.id==='local_medium'?t('strongModel'):m.label;
   choices.push({value:m.id,label:isNewCloudModel(m.id)?label+' · NEW':label,disabled:m.state!=='configured'||activeMode==='build'&&m.mode!=='code'&&!Object.hasOwn(desktopModels,m.id),isNew:isNewCloudModel(m.id)});
  }
  choices.push({value:'__downloads',label:t('modelDownloads'),disabled:localOfferPending});
  choices.push({value:'__desktop',label:t('desktopModels')+'…',disabled:false});
  updateModelSelectIfChanged($('model'),choices);
  const preferred=cfMode==='code'?CF_DEFAULTS.code:cfMode==='work'?CF_DEFAULTS.work:CF_DEFAULTS.chat;
  const defaultId=cfAvailable.find(m=>m.id===preferred)?.id||cfAvailable[0]?.id||((activeMode!=='build'&&localReady)?preferredLocal:'')||desktopChat.availability.installedIDs[0]||'';
  const saved=conversations[activeMode].model;
  const isValid=id=>models.some(m=>m.id===id&&m.state==='configured'&&(activeMode!=='build'||m.mode==='code'||Object.hasOwn(desktopModels,m.id)));
  $('model').value=isValid(selectedId)?selectedId:isValid(saved)?saved:isValid(defaultId)?defaultId:'';
  lastSelectedModel=$('model').value;
  if(cfAvailable.length)cloudDefaultApplied=true;
  if(service||localReady||cfAvailable.length)modelsInitialized=true;
 }
 const workChoices=cfModels.filter(m=>m.available&&m.mode==='work');
 if(workChoices.length){
  const control=$('workspace-model'),old=control.value;
  if([...control.options].map(o=>o.value).join('|')!==workChoices.map(m=>m.id).join('|')){
   control.replaceChildren();
   for(const m of workChoices){const opt=el('option',isNewCloudModel(m.id)?m.label+' · NEW':m.label);opt.value=m.id;if(isNewCloudModel(m.id))opt.classList.add('mg-new-option');control.append(opt);}
  }
  control.value=workChoices.some(m=>m.id===old&&m.available)?old:workChoices.some(m=>m.id===CF_DEFAULTS.work&&m.available)?CF_DEFAULTS.work:workChoices.find(m=>m.available)?.id||'';
 }
 $('model').disabled=busy||activeMode==='worker';$('model').hidden=activeMode==='worker';
 $('model').closest('.model-select-wrap').hidden=activeMode==='worker';
 $('build-tab').setAttribute('aria-pressed',String(activeMode==='build'));$('build-panel').hidden=activeMode!=='build'||!projectOpen;document.body.dataset.projectOpen=String(projectOpen);$('build-files-toggle').hidden=activeMode!=='build';$('build-files-toggle').setAttribute('aria-expanded',String(projectOpen));$('build-start-hint').hidden=activeMode!=='build'||projectOpen;$('build-files-toggle').textContent=t(projectOpen?'hideProject':'showProject');$('title').textContent=t(activeMode==='build'?'buildIntroTitle':'title');document.body.dataset.mode=activeMode;document.querySelector('section.workspace').setAttribute('aria-labelledby',activeMode==='build'&&projectOpen?'build-title':'title');$('mode-current').textContent=t(activeMode==='build'?'buildTab':activeMode==='worker'?'workspaceTab':'chatTab');$('message').placeholder=t(activeMode==='build'?'buildPlaceholder':$('tool').value==='ai_web'?'webPlaceholder':activeMode==='worker'?'inspectionPlaceholder':'placeholder');builder.refresh();
 $('chat-tab').setAttribute('aria-pressed',String(activeMode==='chat'));$('workspace-tab').setAttribute('aria-pressed',String(activeMode==='worker'));$('workspace-panel').hidden=activeMode!=='worker';$('toolbox').hidden=activeMode!=='worker';$('workspace-panel').ariaLabel=t('workspaceLabel');document.querySelector('.workspace-switch').ariaLabel=t('modeGroup');
 const sandbox=['file_sandbox','url_sandbox'].includes($('workspace-tool').value);$('isolation-consent').closest('label').hidden=!sandbox;
 const toolState=service?.tools?.[$('workspace-tool').value];$('workspace-status').textContent=toolState?`${t(toolState.state)}${toolState.reason?' · '+toolState.reason:''}`:t('workspaceStatus');
 for(const option of $('workspace-model').options)option.disabled=!cfModels.some(m=>m.id===option.value&&m.available&&m.mode==='work');
 $('manage-desktop-models').disabled=busy||desktopConnecting;$('desktop-connect').disabled=busy||desktopConnecting;
 updateDesktopInfo();
 const selectedIdForMode=activeMode==='worker'?$('workspace-model').value:$('model').value;
 const selected=models.find(m=>m.id===selectedIdForMode)||cfModels.find(m=>m.id===selectedIdForMode);
 const modelLabel=selected?.label||service?.model?.model||'';
 const modelTask=activeMode!=='worker'||($('workspace-tool').value==='auto'&&!$('file').files?.length);
 const thinkingCloudReady=cfThinkingByMode[cfMode]===true&&cfModels.some(m=>m.id===selectedIdForMode&&m.available&&m.mode===cfMode)&&modelTask;
 $('thinking-toggle').disabled=busy||!thinkingCloudReady;
 $('thinking-toggle').setAttribute('aria-pressed',String(thinkingEnabled&&thinkingCloudReady));
 $('thinking-toggle').classList.toggle('active',thinkingEnabled&&thinkingCloudReady);
 const thinkingModelLabel=cfMode==='code'?'GPT-OSS 120B':'GPT-OSS 20B';
 $('thinking-toggle').title=t(!thinkingCloudReady?'thinkingUnavailable':thinkingEnabled?'thinkingActive':'thinkingInactive')+(thinkingCloudReady?' · '+thinkingModelLabel:'');
 $('model-status').dataset.new=String(isNewCloudModel(selectedIdForMode));
  $('composer-model-new').hidden=activeMode==='worker'||!isNewCloudModel(selectedIdForMode);
  $('workspace-model-new').hidden=activeMode!=='worker'||!isNewCloudModel(selectedIdForMode);
 const modelNotice=locale==='fa'?`مدل انتخاب‌شده: ${modelLabel}`:`Selected model: ${modelLabel}`;
 $('model-status').textContent=(cfAvailable.length?modelNotice:t('modelOff'))+(cfQuotaEnabled?(locale==='fa'?' · سهمیه روزانه، هفتگی و ماهانه':' · Daily, weekly and monthly limits'):'');
 if(cfAvailable.length)document.querySelector('[data-i18n="modelNotice"]').textContent=locale==='fa'?'مدل‌ها از مسیر Vercel و ارائه‌دهندهٔ تنظیم‌شده اجرا می‌شن. مدل‌های غیرفعال از لیست حذف شدن.':'Models run through Vercel and the configured provider. Unavailable models are hidden.';
 $('manage-models').disabled=busy||localOfferPending;
 $('offer-download-button').disabled=busy||!localReady;
 $('offer-compatibility').textContent=localReady?'':t({checking:'localChecking',insecure_context:'localSecure',webgpu_unavailable:'localNoWebGPU',adapter_unavailable:'localNoAdapter',shader_f16_unavailable:'localNoF16'}[localCapabilityReason]||'localCompatibility');
 $('retry-local-capability').hidden=localReady||localCapabilityReason==='checking';
 $('device-note').textContent=!localReady?t('deviceUnsupported'):$('model').value.startsWith('local_')?t(preparedModels.has($('model').value)?'readyDevice':'downloadNeeded'):'';
 for(const option of $('offer-model').options){const m=localModels[option.value];option.textContent=`${t(option.value==='local_fast'?'lightModel':'strongModel')} · ~${m.downloadMB} MB`;}
 $('local-status').textContent=localReady?(locale==='fa'?'اجرای روی دستگاه ممکن است؛ سرعت و حافظه باید هنگام بارگذاری بررسی شوند.':'On-device inference may be supported; loading still depends on memory and device capabilities.'):t('localOff');
  syncExperienceV2({mode:activeMode,locale,busy,selectedId:selectedIdForMode,modelLabel,isNew:isNewCloudModel(selectedIdForMode),thinkingReady:thinkingCloudReady,thinkingOn:thinkingCloudReady&&thinkingEnabled,thinkingModel:thinkingModelLabel});

  $('attach-media-analyze').hidden=!mediaCaps.analyze;
  $('attach-media-generate').hidden=!mediaCaps.generate;
  $('attach-media-analyze').disabled=busy||!mediaCaps.analyze;
  $('attach-media-generate').disabled=busy||!mediaCaps.generate;
 usageView.sync();

}
function showError(key,remember=true){if(account.isBlocked())return;if(typeof key==='object'&&key.error==='quota_exhausted'&&key.usage){accountUsage=key.usage;if(usageView.deny(accountUsage))return;key={...key,error:'quota_request_not_admitted'};}if(typeof key==='object'&&['sign_in_required','account_suspended','ACCOUNT_SUSPENDED','ACCOUNT_REVOKED'].includes(key?.error)){void account.checkSession(true);}if(remember)history.push({error:key});const card=el('article',undefined,'result error'),text=typeof key==='object'?errorMessage(key,locale):t(key),heading=el('h3',text,'outcome');card.append(heading);card.setAttribute('role','alert');$('conversation').append(card);if(remember&&!matchMedia('(prefers-reduced-motion: reduce)').matches){heading.setAttribute('aria-label',text);const ink=el('span',text);ink.setAttribute('aria-hidden','true');heading.replaceChildren(ink);typeText(text,value=>{ink.textContent=value;},{charactersPerSecond:130}).catch(()=>{ink.textContent=text;});}}
function renderResponse(response,remember=true){
 if(remember)history.push({response});
 if(response.error){showError(publicFailure(response),false);return;}
 if(response.buildProposal){const card=builder.proposal(response.buildProposal,response.generated);const evidence=renderResearchEvidence(response.generated?.webSearch,locale);if(evidence)card.append(evidence);if(response.generated?.webNotice)card.append(el('p',t(response.generated.webNotice),'web-result-notice'));$('conversation').append(card);return card;}
 if(response.workPlan){const plan=el('article',undefined,'result workspace-plan');plan.append(el('div',t('workPlan'),'eyebrow'),el('p',response.workPlan.text,'answer'),el('p',`${response.workPlan.provider} · ${response.workPlan.model}`,'muted'));$('conversation').append(plan);}else if(response.workPlanError){$('conversation').append(el('p',t('workPlanUnavailable')+' '+errorMessage(response.workPlanError,locale),'muted'));}
 if(response.results){for(const result of response.results)renderResponse({result},false);if(response.message){const n=el('article',undefined,'result');n.append(el('p',response.message));$('conversation').append(n);}return;}
 if(response.message){const n=el('article',undefined,response.interrupted?'reply-stopped':'result');n.append(el('p',response.interrupted?t('stopped'):response.message));$('conversation').append(n);return;}
 if(response.generated){
  const n=el('article',undefined,'result assistant-message'),answer=el('div',undefined,'answer');renderRichText(answer,response.generated.text,locale);answer.dir='auto';n.ariaLabel='MalGuard AI';
  const actions=el('div',undefined,'response-actions'),details=el('details',undefined,'response-details'),summary=el('summary'),detailLabel=el('span',t('responseDetails'),'sr-only');detailLabel.dataset.i18n='responseDetails';summary.title=t('responseDetails');summary.append(responseIcon('details'),detailLabel);details.append(summary,el('p',t('generated')),el('p',`${response.generated.provider} · ${response.generated.model}`));
   if(response.generated.webSearch?.sources?.length)details.append(el('p',t('researchLimit')));
   if(response.generated.auto?.selectedModelId)details.append(el('p',(locale==='fa'?'مدل خودکار: ':'Auto model: ')+(response.generated.auto.selectedLabel||response.generated.auto.selectedModelId)));
  const copy=el('button',undefined,'copy-response'),copyLabel=el('span',t('copy'),'sr-only');copyLabel.dataset.i18n='copy';copy.type='button';copy.title=t('copy');copy.append(responseIcon('copy'),copyLabel);copy.onclick=async()=>{try{await navigator.clipboard.writeText(response.generated.text);copyLabel.textContent=t('copied');copy.title=t('copied');setTimeout(()=>{copyLabel.textContent=t('copy');copy.title=t('copy');},1800);}catch{copyLabel.textContent=t('copy');}};
   const evidence=renderResearchEvidence(response.generated.webSearch,locale);
   if(response.generated.webNotice)n.append(el('p',t(response.generated.webNotice),'web-result-notice'));
   attachResearchCitations(answer,response.generated.webSearch,locale);
   actions.append(copy,details);n.append(answer);if(evidence)n.append(evidence);n.append(actions);if(response.interrupted)n.append(el('p',t('stopped'),'reply-stopped'));$('conversation').append(n);return n;
 }
 const r=response.result;if(!r){showError('streamError',false);return;}
 const card=el('article',undefined,`result ${r.outcome}`);card.append(el('div',names[r.tool],'eyebrow'),el('h3',t(r.outcome),'outcome'));
 const info=el('details',undefined,'inspection-details');info.append(el('summary',t('metadata')));
 const time=el('time',new Date(r.checkedAt).toLocaleString(locale==='fa'?'fa-IR':'en-GB'));time.dateTime=r.checkedAt;info.append(time);
 if(r.failure)card.append(el('p',errorMessage(r.failure,locale),'service-failure'));
 if(r.reason)info.append(el('p',locale==='fa'?'پیش‌نیاز ابزار فراهم نیست یا بررسی کامل نشده است؛ وضعیت سرویس و ورودی را کنترل کنید.':'A tool prerequisite is missing or the check is incomplete. Review the service status and input.'));
 if(r.evidence.length){info.append(el('h4',t('evidence')));const list=el('ul');for(const item of r.evidence){const li=el('li',item.detail);if(item.observation)li.append(el('p',item.observation));if(item.location)li.append(el('code',item.location));list.append(li);}info.append(list);}
 info.append(el('h4',t('sources')));const list=el('ul');for(const s of r.sources){const item=el('li');try{const u=new URL(s.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw new Error();const a=el('a',s.name);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';item.append(a);}catch{item.append(el('span',s.name));}item.append(el('p',`${s.status} · ${new Date(s.checkedAt).toLocaleString(locale==='fa'?'fa-IR':'en-GB')}`));list.append(item);}info.append(list);
 if(Object.keys(r.metadata).length)info.append(el('h4',t('technical')),el('code',JSON.stringify(r.metadata,null,2)));
 info.append(el('h4',t('limits')));const limits=el('ul');for(const v of r.limitations)limits.append(el('li',v));info.append(limits);card.append(info);$('conversation').append(card);
}
async function fileData(file){const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {name:file.name,base64:btoa(binary)};}
$('language').onclick=()=>{if(busy)return;locale=locale==='fa'?'en':'fa';try{localStorage.setItem('malguard.ai.locale.v1',locale);}catch{}translate();};
$('clear').onclick=()=>{if(!busy){weatherContinuation=undefined;library.capture();library.fresh();history.length=0;modelHistory.length=0;$('conversation').replaceChildren();$('message').value='';resizeComposerInput();refreshComposerInputState();$('message').focus({preventScroll:true});}};
$('remove-file').onclick=()=>{$('file').value='';$('filename').textContent='';$('remove-file').hidden=true;refreshComposerInputState();};
$('file').onchange=()=>{const f=$('file').files[0];if(f&&(!f.size||f.size>1048576)){$('remove-file').click();showError('fileTooLarge');return;}$('filename').textContent=f?.name||'';$('remove-file').hidden=!f;if(f){$('isolation-consent').checked=false;switchMode('worker',{carryDraft:true});if(!['gta_guard','file_sandbox'].includes($('workspace-tool').value))$('workspace-tool').value='auto';$('tool').value=$('workspace-tool').value;renderStatus();}};
function downloadInfo(model){
 const m=localModels[model];
 const use=locale==='fa'?(model==='local_fast'?'سبک‌تر؛ برای سلام‌واحوال‌پرسی، پرسش کوتاه و نوشتن ساده. ':'قوی‌تر از مدل ۱٫۷B این فهرست؛ برای توضیح، نوشتن و کمک به کدنویسی کوتاه، با نیاز حافظهٔ بیشتر. '):(model==='local_fast'?'Light; for short everyday questions and simple writing. ':'Larger than this list’s 1.7B model; for explanations, writing and short coding help, with higher memory needs. ');
 return use+(locale==='fa'?`این مدل حدود ${m.downloadMB} مگابایت دانلود و حدود ${m.gpuMB} مگابایت حافظهٔ گرافیکی نیاز دارد. فایل‌ها از Hugging Face و GitHub دریافت و روی همین دستگاه ذخیره می‌شوند؛ متن گفت‌وگو برای اجرای محلی ارسال نمی‌شود. ممکن است اینترنت، باتری و فضای ذخیره‌سازی زیادی مصرف شود.`:`This model downloads about ${m.downloadMB} MB and needs roughly ${m.gpuMB} MB GPU memory. Files come from Hugging Face and GitHub and are cached on this device. Local inference does not upload conversation text. Data, battery and storage usage can be substantial.`);
}
async function allowDownload(model){
 if(downloadPermissions.has(model))return true;
 const dialog=$('local-download');
 $('download-info').textContent=downloadInfo(model);
 dialog.returnValue='cancel';dialog.showModal();const accepted=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='download'),{once:true}));
 if(accepted)downloadPermissions.add(model);return accepted;
}
async function offerLocalModels(){
 if(busy||localOfferPending)return;
 localOfferPending=true;renderStatus();
 $('offer-model').value=Object.hasOwn(localModels,$('model').value)?$('model').value:'local_fast';
 const dialog=$('local-offer');
 $('offer-model').onchange=()=>{$('offer-size').textContent=downloadInfo($('offer-model').value);};
 $('offer-model').onchange();
 let accepted;
 try{dialog.returnValue='later';dialog.showModal();accepted=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='download'),{once:true}));}
 finally{localOfferPending=false;renderStatus();}
 if(!accepted||!localReady){renderStatus();return;}
 const model=$('offer-model').value;
 downloadPermissions.add(model);preparingModel=model;const turn=beginTurn('localLoading',{recordTiming:false});
 $('model-progress').hidden=false;$('download-progress').value=0;$('progress-label').textContent=`${t('localLoading')} · 0%`;
 let completed=false;
 try{await localChat.prepare(model,percent=>{setActivity('localLoading',`${percent}%`);$('download-progress').value=percent;$('progress-label').textContent=`${t('localLoading')} · ${percent}%`;});turn.controller.signal.throwIfAborted();$('model').value=model;preparedModels.add(model);completed=true;}
 catch{downloadPermissions.delete(model);if(!turn.controller.signal.aborted)showError('localFailed');}
 finally{preparingModel=undefined;$('model-progress').hidden=true;endTurn(turn);if(completed){rememberLocalModel();$('local-status').textContent=t('localPrepared');}else if(turn.controller.signal.aborted)$('local-status').textContent=t('downloadCancelled');}
}
async function welcomeLocalModels(){
 if(welcomeSeen)return;
 welcomeSeen=true;
 try{localStorage.setItem('malguard.ai.welcome.v3','seen');}catch{}
 const dialog=$('local-welcome');dialog.returnValue='later';dialog.showModal();
 await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
 if(dialog.returnValue==='choose')await offerLocalModels();
}
async function runLocal(model,message){
 if(!localReady){showError('localFailed');return;}
 if(message.length>600){showError('localTooLong');return;}
 if(!await allowDownload(model)||busy||activeMode!=='chat'||$('message').value.trim()!==message)return;
 const turn=beginTurn('thinking');
 history.push({bubble:message});$('conversation').append(el('div',message,'bubble'));
 try{
  const language=replyLanguage(message,locale,modelHistory);
  const generated=await deviceWebReply(message,message,turn,(prompt,toolPolicy)=>localChat.respond({model,message:prompt,toolPolicy,locale:language,history:modelHistory},percent=>setActivity('localLoading',`${percent}%`),()=>setActivity('thinking')));
  preparedModels.add(model);
  await presentResponse({generated},turn);modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:generated.text.slice(0,2000)});modelHistory.splice(0,Math.max(0,modelHistory.length-8));if($('message').value.trim()===message)$('message').value='';
 }catch(error){if(turn.controller.signal.aborted)stopped(turn);else showError(error?.code==='web_search_unavailable'?{error:error.code}:'localFailed');}finally{endTurn(turn);}
}
let modelSharePromptPending=false;
async function requestModelShare(){
 if($('model-consent').checked)return true;
 if(modelSharePromptPending)return false;
 modelSharePromptPending=true;
 const dialog=$('model-share-dialog');let allowed=false;
 try{dialog.returnValue='cancel';dialog.showModal();allowed=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));}
 finally{modelSharePromptPending=false;}
 if(allowed){$('model-consent').checked=true;$('model-consent').dispatchEvent(new Event('change'));}
 return allowed;
}
async function runBuild(message){
 let prompt;try{prompt=builder.prompt(message);}catch{showError('buildTooLarge');return;}
 const selected=$('model').value,native=Object.hasOwn(desktopModels,selected);
 if(!selected){showError('buildNoModel');return;}
 if(!native&&!$('model-consent').checked){if(!await requestModelShare()||activeMode!=='build'||$('message').value.trim()!==message||$('model').value!==selected)return;}
 const contextHistory=modelHistory.slice(-6),revision=builder.revision;
 builder.consumeShare();const turn=beginTurn('thinking');history.push({bubble:message});followReply(()=>$('conversation').append(el('div',message,'bubble')));
 try{
 let generated;
 if(native)generated=await deviceWebReply(message,prompt,turn,(input,toolPolicy)=>desktopChat.respond({model:selected,message:input,toolPolicy,locale:replyLanguage(message,locale,contextHistory),history:contextHistory,signal:turn.controller.signal}));
 else generated=await cloudWebReply({mode:'code',model:selected,message:prompt,history:contextHistory,sessionToken:account.getToken(),quotaEnabled:cfQuotaEnabled,freeFallback:$('free-fallback-consent').checked,thinking:thinkingEnabled&&cfThinkingByMode.code},message,turn);
 if(generated.usage){accountUsage=generated.usage;renderStatus();}
 if(!generated?.text)throw new Error('missing_response');turn.controller.signal.throwIfAborted();const proposal=parseProposal(generated.text);await presentResponse({generated,...(proposal?{buildProposal:proposal}:{})},turn);if(!proposal)$('build-status').textContent=/<(?:file|summary)\b/.test(generated.text)?t('buildUnstructured'):'';if(proposal){setProjectOpen(true);const explicit=/(?:^|[\s،])(?:بساز(?:ش|ید)?|پیاده\s*کن|اجرا\s*کن|تغییر\s*بده|درستش\s*کن|build|create|implement|make|edit|fix|run)(?:$|[\s،.!؟?])/iu.test(message)&&!/^(?:how|why|what|چطور|چگونه|چرا|توضیح)/iu.test(message);if(explicit&&$('build-auto-run').checked&&revision===builder.revision&&builder.apply(proposal)){if(Object.keys(proposal.files).some(name=>/\.(html|css|js)$/.test(name)))builder.run();}}modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:generated.text.length<=2000?generated.text:proposal?('Proposal: '+proposal.summary+'; files: '+Object.keys(proposal.files).join(', ')).slice(0,2000):generated.text.slice(0,2000)});modelHistory.splice(0,Math.max(0,modelHistory.length-6));if($('message').value.trim()===message)$('message').value='';
 }catch(error){if(turn.controller.signal.aborted)stopped(turn);else showError({error:error?.code|| (error.name==='TimeoutError'?'provider_timeout':'model_unavailable'),retryAfterSeconds:error?.retryAfterSeconds,retryAt:error?.retryAt,usage:error?.usage,budget:error?.budget});}finally{endTurn(turn);}
}
$('build-files-toggle').onclick=()=>setProjectOpen(!projectOpen);
$('stop-local').onclick=stopTurn;
$('manage-models').onclick=offerLocalModels;

let webConsentPending=false;
async function requestAutomaticWebPermission(turn){
 if($('automatic-web-consent').checked)return true;
 if(webConsentPending)throw new DOMException('Web permission is pending','AbortError');
 const dialog=$('web-search-consent'),stop=()=>dialog.open&&dialog.close('dismiss');
 webConsentPending=true;
 try{
  turn.controller.signal.throwIfAborted();
  turn.controller.signal.addEventListener('abort',stop,{once:true});
  dialog.returnValue='dismiss';dialog.showModal();
  const choice=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));
  turn.controller.signal.throwIfAborted();
  if(choice==='allow'){
   $('automatic-web-consent').checked=true;$('automatic-web-consent').dispatchEvent(new Event('change'));
   return true;
  }
  if(choice==='cancel')return false;
  turn.controller.abort();turn.controller.signal.throwIfAborted();
 }finally{turn.controller.signal.removeEventListener('abort',stop);webConsentPending=false;}
}
const deviceWebAvailable=()=>['configured','available'].includes(service?.tools?.ai_web?.state);
function deviceWebReply(message,prompt,turn,respond){
 return runDeviceWebTurn({
  prompt,query:deviceWebAvailable()?eligibleQuery(message):undefined,
  respond:(input,policy)=>{turn.controller.signal.throwIfAborted();return respond(input,policy);},
  permission:()=>requestAutomaticWebPermission(turn),
  lookup:async lookup=>{
   setActivity('searching');
   try{return await lookupForDevice({lookup,locale,endpoint:apiUrl('chat'),signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(15000)])});}
   catch(error){throw Object.assign(error,{code:'web_search_unavailable'});}
  }
 });
}
async function cloudWebReply(args,question,turn){
 const run=(webMode,searchQuery,remoteLookup)=>callCFModel({...args,webMode,searchQuery,remoteLookup,
  signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(webMode==='model'?85000:50000)])});
 // Do not fall back to the old, client-directed search when the new gateway isn't installed.
 if(!cfNativeWebAvailable)return run('off');
 const query=eligibleQuery(question);
 try{return await run('model',query,$('automatic-web-consent').checked);}
 catch(error){
  if(error?.code!=='model_web_permission_required')throw error;
  const allowed=await requestAutomaticWebPermission(turn);
  if(allowed){setActivity('searching');return run('model',query,true);}
  const reply=await run('model');
  return {...reply,webNotice:'webNotUsed'};
 }
}

function clearMediaDraft(){
 mediaAction='off';mediaFile=null;
 $('media-file').value='';
 $('media-draft').hidden=true;
 $('media-draft-description').textContent='';
 $('message').placeholder=t('placeholder');
 renderStatus();
}
function showMediaDraft(){
 $('media-draft').hidden=mediaAction==='off';
 $('media-draft-description').textContent=mediaAction==='analyze'?
   (locale==='fa'?'تحلیل تصویر: ':'Analyze image: ')+(mediaFile?.name||''):
   mediaAction==='generate'?(locale==='fa'?'ایجاد تصویر با هوش مصنوعی':'Create image with AI'):'';
 $('message').placeholder=mediaAction==='generate'?
   (locale==='fa'?'تصویری که می‌خوای رو توصیف کن…':'Describe an image to create…'):
   mediaAction==='analyze'?(locale==='fa'?'درباره تصویر چه می‌خوای بدونی؟':'What should I check in this image?'):t('placeholder');
}
async function confirmMediaShare(){
 const dialog=$('media-consent');
 dialog.returnValue='cancel';dialog.showModal();
 return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));
}
async function runMedia(message){
 const action=mediaAction,file=mediaFile;
 if(action==='off'||activeMode!=='chat'||action==='analyze'&&!file||action==='generate'&&!message)return;
 if(action==='analyze'&&!mediaCaps.analyze||action==='generate'&&!mediaCaps.generate){showError('mediaUnavailable');return;}
 if(!$('model-consent').checked){
  if(!await requestModelShare()||activeMode!=='chat'||mediaAction!==action)return;
 }
 if(!await confirmMediaShare()||activeMode!=='chat'||mediaAction!==action)return;
 if(busy)return;
 const requestPrompt=message||(locale==='fa'?'محتوای تصویر را توضیح بده و عناصر مشکوک را به‌عنوان موارد تأییدنشده مشخص کن.':'Describe this image and flag suspicious elements as unverified.');
 let image;
 try{
  if(action==='analyze')image=await toMediaPayload(file);
 }catch{showError('mediaInvalid');return;}
 const turn=beginTurn(action==='analyze'?'readingFile':'thinking');
 history.push({bubble:message||file?.name||requestPrompt});
 followReply(()=>$('conversation').append(el('div',message||file?.name||requestPrompt,'bubble')));
 try{
  const output=await callMedia({action,prompt:requestPrompt,...(image?{image}:{}),sessionToken:account.getToken(),
   signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(57000)])});
  turn.controller.signal.throwIfAborted();
  const text=action==='analyze'?
   output.text+'\n\n'+(locale==='fa'?'این تحلیل تصویری است، نه اسکن ضدبدافزار.':'Visual interpretation, not antivirus scanning.'):
   (locale==='fa'?'تصویر ساخته شد.':'Image created.')+' · '+output.model;
  const generated={text,model:output.model,provider:output.provider,securityAnalysis:false};
  if(action==='analyze')await presentResponse({generated},turn);
  else{
   const card=renderResponse({generated},false);
   const img=el('img',undefined,'media-generated-image');
   img.src='data:image/jpeg;base64,'+output.image;
   img.alt=(locale==='fa'?'تصویر ساخته‌شده: ':'Generated image: ')+requestPrompt.slice(0,130);
   img.loading='lazy';img.decoding='async';
   const download=el('a',locale==='fa'?'دریافت تصویر JPG':'Download JPG','media-download');
   download.href=img.src;download.download='malguard-ai-image.jpg';download.rel='noopener';
   card.append(img,download);
   history.push({response:{generated}});
   turn.completed=true;
  }
  if($('message').value.trim()===message)$('message').value='';
  clearMediaDraft();
 }catch(error){if(turn.controller.signal.aborted)stopped(turn);else showError({error:error?.message||'media_provider_unavailable'});}
 finally{endTurn(turn);}
}
$('attach-media-analyze').onclick=()=>{
 if(busy||!mediaCaps.analyze)return;
 if(activeMode!=='chat')switchMode('chat',{carryDraft:true});
 closeAttach();$('media-file').click();
};
$('attach-media-generate').onclick=()=>{
 if(busy||!mediaCaps.generate)return;
 if(activeMode!=='chat')switchMode('chat',{carryDraft:true});
 mediaFile=null;mediaAction='generate';
 showMediaDraft();closeAttach();renderStatus();$('message').focus();
};
$('media-file').onchange=()=>{
 const f=$('media-file').files?.[0];
 if(!f)return;
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||!f.size||f.size>MEDIA_LIMIT_BYTES){
  $('media-file').value='';showError('mediaInvalid');return;
 }
 mediaAction='analyze';mediaFile=f;
 showMediaDraft();renderStatus();$('message').focus();
};
$('media-draft-remove').onclick=clearMediaDraft;
function closeAttach(focus=false){$('attach-options').hidden=true;$('attach-toggle').setAttribute('aria-expanded','false');if(focus)$('attach-toggle').focus();}
$('attach-toggle').onclick=()=>{if(busy)return;const opening=$('attach-options').hidden;$('attach-options').hidden=!opening;$('attach-toggle').setAttribute('aria-expanded',String(opening));};
$('attach-file').onclick=()=>{closeAttach();$(activeMode==='build'?'build-import':'file').click();};
function chooseAction(mode,tool){if(busy)return;switchMode(mode,{carryDraft:true});$('tool').value=tool;$('workspace-tool').value=tool;closeAttach();translate();$('message').placeholder=t(tool==='ai_web'?'webPlaceholder':mode==='worker'?'inspectionPlaceholder':'placeholder');$('message').focus();}
$('attach-chat').onclick=()=>chooseAction('chat','auto');
$('attach-inspect').onclick=()=>chooseAction('worker','auto');
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.attach-menu'))closeAttach();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('attach-options').hidden){closeAttach(true);event.preventDefault();}});
document.addEventListener('pointerdown',event=>{const panel=$('settings-panel');if(panel.open&&!panel.contains(event.target))panel.open=false;});
document.addEventListener('keydown',event=>{if(event.key==='Escape')$('settings-panel').open=false;});
$('cancel-download').onclick=()=>{if(preparingModel){downloadPermissions.delete(preparingModel);stopTurn();}};
$('remove-models').onclick=async()=>{if(busy)return;busy=true;renderStatus();try{await localChat.clear();downloadPermissions.clear();preparedModels.clear();$('local-status').textContent=t('localRemoved');}catch{$('local-status').textContent=t('localFailed');}finally{busy=false;renderStatus();}};
addEventListener('pagehide',()=>{builder.stop();stopTurn();desktopDownloadController?.abort();localChat.stop();desktopChat.stop();});
$('message').addEventListener('input',()=>{
 resizeComposerInput();
 refreshComposerInputState();
});
$('message').addEventListener('keydown',event=>{
 // Soft-keyboard Enter inserts a newline; Ctrl/Cmd+Enter explicitly sends.
 // Desktop plain Enter sends, while Shift+Enter always inserts a newline.
 if(event.key!=='Enter'||event.isComposing||event.shiftKey||event.altKey)return;
 const explicit=event.ctrlKey||event.metaKey;
 const desktop=window.matchMedia('(pointer:fine) and (min-width: 761px)').matches;
 if(!explicit&&!desktop)return;
 event.preventDefault();
 if(!busy&&($('message').value.trim()||(activeMode==='worker'&&$('file').files?.[0])))$('composer').requestSubmit();
});
function localizeLocationControls(){
 const fa=locale==='fa';
 const control=$('location-mode');
 $('location-settings-title').textContent=fa?'موقعیت مکانی دستگاه':'Device location';
 $('location-browser-test').textContent=fa?'درخواست یا بررسی مجوز مرورگر':'Request or check browser permission';
 $('location-browser-help').textContent=fa?'این بررسی موقعیتت رو به سرور نمی‌فرسته. اگر مرورگر قبلاً رد کرده، مجوز موقعیت این سایت رو توی تنظیمات مرورگر تغییر بده.':'This check does not send your location to a server. If your browser previously blocked access, change this site’s location permission in the browser.';
 renderLocationTester();
 $('location-mode-label').textContent=fa?'موقعیت برای پاسخ‌های محلی':'Location for local answers';
 $('location-mode-help').textContent=fa?'«همیشه» فقط برای پرسش‌های مرتبط در همین مرورگر است، نه در پس‌زمینه. برای هواشناسی، فقط محدودهٔ تقریبی به MET Norway فرستاده می‌شود.':'Always applies only to relevant questions in this browser, never in the background. Weather sends only an approximate area to MET Norway.';
 const labels=fa?['هر بار بپرس','همیشه اجازه بده','خاموش']:['Ask each time','Always allow','Off'];
 Array.from(control.options,(option,i)=>{option.textContent=labels[i];});
}
async function requestLocalPermission(intent,signal,fa,beginPosition){
 const dialog=$('location-consent');
 $('location-consent-title').textContent=fa?'اجازه می‌دی از موقعیتت استفاده کنم؟':'Use your location?';
 dialog.dir=fa?'rtl':'ltr';
 dialog.lang=fa?'fa':'en';
 $('location-consent-copy').textContent=fa
  ?'«فقط همین بار» برای همین پیام است. «همیشه» فقط برای پرسش‌های مرتبط در این مرورگر است و از تنظیمات ← دسترسی‌ها می‌تونی خاموشش کنی.'
  :'“Allow once” applies only to this message. “Always allow” applies only to relevant questions in this browser and can be turned off in Settings → Permissions.';
 $('location-consent-detail').textContent=fa
  ?`${intent.weather?'این پیش‌بینی به موقعیت تقریبی نیاز دارد. ':''}موقعیت دقیق روی دستگاه می‌ماند. برای سؤال‌های هواشناسی، فقط محدوده‌ای حدود ۱۰ کیلومتر به MET Norway فرستاده می‌شود. این پاسخ‌ها در تاریخچه ذخیره نمی‌شوند.`
  :`${intent.weather?'This forecast needs an approximate location. ':''}Precise location stays on-device. For weather questions, only an approximately 10 km area is sent to MET Norway. These answers are not saved to chat history.`;
 $('location-decline').textContent=fa?'اجازه نمی‌دم':'Don’t allow';
 $('location-allow').textContent=fa?'فقط همین بار':'Allow once';
 $('location-always').textContent=fa?'همیشه اجازه بده':'Always allow';
 signal.throwIfAborted();
 const abort=()=>{if(dialog.open)dialog.close('decline');};
 const form=dialog.querySelector('form');
 const accept=event=>{
  if(!signal.aborted&&['once','always'].includes(event.submitter?.value))beginPosition();
 };
 form.addEventListener('submit',accept);
 signal.addEventListener('abort',abort,{once:true});
 try{
  dialog.returnValue='decline';dialog.showModal();
  return await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));
 }finally{signal.removeEventListener('abort',abort);form.removeEventListener('submit',accept);}
}
function showUnknownWeatherCity(message,fa){
 followReply(()=>{
  $('conversation').append(el('div',message,'bubble'));
  const card=el('article',undefined,'result local-context-card');
  card.append(el('p',fa?'این شهر رو توی فهرست هواشناسی پیدا نکردم. مثلاً تهران، مشهد، شیراز یا برلین رو امتحان کن. سؤال هواشناسی قبلی هنوز فعاله.':'I couldn’t match that city in the forecast list. Try Tehran, Mashhad, Shiraz, or Berlin. Your previous weather question is still active.','answer local-context-reply'));
  $('conversation').append(card);
 });
 $('message').value='';resizeComposerInput();refreshComposerInputState();
}
async function runLocalContext(message,intent){
 const turn=beginTurn('preparing',{recordTiming:false}),signal=turn.controller.signal,fa=/[\u0600-\u06ff]/u.test(message)||locale==='fa';
 turn.localContext=true;
 followReply(()=>$('conversation').append(el('div',message,'bubble')));
 if($('message').value.trim()===message)$('message').value='';
 try{
  const result=await collectLocalContext({intent,mode:$('location-mode').value,geolocation:navigator.geolocation,signal,
   consent:(kind,beginPosition)=>requestLocalPermission(kind,signal,fa,beginPosition),
   rememberAlways:()=>{if(saveLocationMode(permissionStorage,'always'))$('location-mode').value='always';},
   forgetAlways:()=>{rememberLocationAsAsk();renderLocationTester();},
   lookupZone:async(lat,lon)=>(await import('./vendor/tz-lookup-6.1.25.mjs')).default(lat,lon),
   fetchWeather:async grid=>{
    const response=await fetch('/api/local-weather',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(grid),signal:AbortSignal.any([signal,AbortSignal.timeout(8500)])});
    if(!response.ok)throw Error('weather_unavailable');
    return await response.json();
   }
  });
  signal.throwIfAborted();
  if(intent.weather&&intent.weatherQuery?.period!=='unsupported'){
   if(intent.city||!result.weather)weatherContinuation={
    weatherQuery:intent.weatherQuery,city:intent.city,needsCity:!intent.city,expires:Date.now()+CITY_PROMPT_TTL
   };
  }
  const card=el('article',undefined,'result local-context-card');
  card.setAttribute('aria-label',fa?'پاسخ محلی':'Local answer');
  card.append(el('p',locationReply({intent,result,locale:fa?'fa':'en'}),'answer local-context-reply'));
  if(result.weather&&Number.isFinite(result.weather.temperature)){
   const a=el('a',fa?'منبع هواشناسی: MET Norway (CC BY 4.0)':'Weather: MET Norway (CC BY 4.0)','research-link');
   a.href='https://api.met.no/weatherapi/locationforecast/2.0/documentation';a.target='_blank';a.rel='noopener noreferrer';
   card.append(a);
   if(result.city){
    const cities=el('a',fa?'نام و مرکز شهر: GeoNames (CC BY 4.0)':'City center: GeoNames (CC BY 4.0)','research-link');
    cities.href='https://www.geonames.org/'+result.city.id+'/';cities.target='_blank';cities.rel='noopener noreferrer';card.append(cities);
   }
  }
  followReply(()=>$('conversation').append(card));
  turn.completed=true;
 }catch(error){
  if(!signal.aborted)followReply(()=>$('conversation').append(el('p',fa?'پاسخ محلی در دسترس نبود. دوباره امتحان کن.':'Local information is unavailable. Try again.','result error')));
 }finally{endTurn(turn);}
}
$('composer').onsubmit=async event=>{
 event.preventDefault();if(account.isBlocked())return;if(busy){stopTurn();return;}
 const message=$('message').value.trim(),mode=activeMode,file=mode==='worker'?$('file').files[0]:undefined,tool=mode==='worker'?$('workspace-tool').value:'auto';
 if(mode==='chat'&&mediaAction==='off'){
  const recentWeather=weatherContinuation&&Date.now()<weatherContinuation.expires?weatherContinuation:undefined;
  const named=resolveWeatherCityTurn(message,recentWeather);
  if(named?.cityMissing){showUnknownWeatherCity(message,locale==='fa'||/[\u0600-\u06ff]/u.test(message));return;}
  weatherContinuation=undefined;
  const local=named?{weather:true,...named}:localIntent(message);
  if(local){await runLocalContext(message,local);return;}
 }else weatherContinuation=undefined;
 if(usageView.locked())return;
 if(mediaAction!=='off'&&mode==='chat'){await runMedia(message);return;}
 if(!message&&!file)return;
 if(mode==='build'){await runBuild(message);return;}
  if(mode==='chat'){
    const identity=answerIdentityQuestion(message,modelHistory);
    if(identity){
      const turn=beginTurn('thinking');
      history.push({bubble:message});
      followReply(()=>$('conversation').append(el('div',message,'bubble')));
      try{
        const generated={text:identity.text,provider:'malguard',model:'product_identity',securityAnalysis:false};
        await presentResponse({generated},turn);
        modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:generated.text});
        modelHistory.splice(0,Math.max(0,modelHistory.length-8));
        if($('message').value.trim()===message)$('message').value='';
      }finally{endTurn(turn);}
      return;
    }
  }
 const consent={fileUpload:$('file-consent').checked,websiteFetch:$('website-consent').checked,remoteLookup:$('lookup-consent').checked,modelShare:$('model-consent').checked,...(mode==='worker'?{isolatedExecution:$('isolation-consent').checked}:{})};
 let input={};
 if(file&&!consent.fileUpload){showError('consentMissing');$('settings-panel').open=true;$('permissions').open=true;return;}
 if(tool==='ai_web')input.query=message.slice(0,500);
 // URL/hash routing is validated again on the server before any tool starts.
 const effective=mode==='chat'?'model':tool==='auto'?(file?'gta_guard':/(?:^|\s)[a-f\d]{64}(?=$|\s)/i.test(message)?'malwarebazaar':/https?:\/\//i.test(message)?'game_scam_guard':'model'):tool;
 const selected=mode==='worker'?$('workspace-model').value:$('model').value,cloudAuto=selected==='auto'&&service?.model?.models?.some(m=>m.id==='auto'&&m.state==='configured'),plan=selected==='auto'?(cloudAuto?planCloudChat(message,modelHistory,{models:service.model.models,mode:activeMode}):planChat(message,modelHistory)):null;
 if(effective==='model'&&mode==='chat'&&(selected.startsWith('local_')||!cloudAuto&&plan?.model?.startsWith('local_'))){await runLocal(plan?.model||selected,message);return;}
 if(mode==='chat'&&Object.hasOwn(desktopModels,selected)){await runDesktop(selected,message);return;}
 const directMode=mode==='chat'?'chat':mode==='worker'&&effective==='model'?'work':null;
 if(directMode){
  const chosen=directMode==='work'?$('workspace-model').value:selected;
  if(!cfModels.some(m=>m.id===chosen&&m.available&&m.mode===directMode)){showError('modelOff');return;}
  if(!consent.modelShare){
   if(!await requestModelShare()||activeMode!==mode||$('message').value.trim()!==message)return;
  }
  if(busy||activeMode!==mode||$('message').value.trim()!==message||(directMode==='work'?$('workspace-model').value:$('model').value)!==chosen)return;
  const turn=beginTurn('thinking');
  history.push({bubble:message});followReply(()=>$('conversation').append(el('div',message,'bubble')));
  try{
   const generated=await cloudWebReply({mode:directMode,model:chosen,message,history:modelHistory.slice(-6),sessionToken:account.getToken(),quotaEnabled:cfQuotaEnabled,freeFallback:$('free-fallback-consent').checked,thinking:thinkingEnabled&&cfThinkingByMode[directMode]},message,turn);
    if(generated.usage){accountUsage=generated.usage;renderStatus();}
   await presentResponse({generated},turn);
   modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:generated.text.slice(0,2000)});
   while(modelHistory.length>8)modelHistory.shift();
   if($('message').value.trim()===message)$('message').value='';
  }catch(e){if(turn.controller.signal.aborted)stopped(turn);else showError({error:e?.code||'provider_unavailable',retryAfterSeconds:e?.retryAfterSeconds,retryAt:e?.retryAt,usage:e?.usage});}
  finally{endTurn(turn);}
  return;
 }
 if(['file_sandbox','url_sandbox'].includes(tool)&&!consent.isolatedExecution){showError('isolationMissing');$('isolation-consent').focus();return;}
 if(!service?.enabled){showError('offline');return;}
 if(effective==='model'&&(plan?.needsWeb||['gemini_flash','groq_qwen','groq_gptoss'].includes(selected)&&planChat(message,modelHistory).needsWeb)&&!consent.remoteLookup){showError('consentMissing');$('settings-panel').open=true;$('permissions').open=true;return;}
 if(['game_scam_guard','url_sandbox'].includes(effective)&&!consent.websiteFetch||['malwarebazaar','urlhaus','ai_web'].includes(effective)&&!consent.remoteLookup){showError('consentMissing');$('settings-panel').open=true;$('permissions').open=true;return;}
 if(effective==='model'&&mode==='chat'&&service.model.state==='configured'&&!consent.modelShare){if(!await requestModelShare()||activeMode!==mode||$('message').value.trim()!==message||$('model').value!==selected)return;consent.modelShare=true;}
 const turn=beginTurn('connecting');history.push({bubble:message||file.name});followReply(()=>$('conversation').append(el('div',message||file.name,'bubble')));
 try{
  if(file){setActivity('readingFile');input={file:await fileData(file)};setActivity('connecting');}
  turn.controller.signal.throwIfAborted();
  const response=await fetch(apiUrl('chat'),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify({message,tool,locale,input,consent:mode==='worker'?{...consent,modelShare:false}:consent,mode,model:mode==='worker'?'cf_qwen3':selected,history:mode==='worker'?[]:modelHistory.slice(-8)}),signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(mode==='worker'?110000:60000)])});
  if(!response.ok){let failure;try{failure=await response.json();}catch{}const details=publicFailure(failure,response.status===429?'rate_limited':response.status===503?'service_busy':response.status>=500?'provider_unavailable':'invalid_request');if(!details.retryAt)Object.assign(details,retryDetails(response.headers.get('retry-after')));showError(details);return;}
  let result;
  await readStream(response,data=>{
   turn.controller.signal.throwIfAborted();
   if(data.event){
    const {phase,tool}=data.event;
    if(phase==='model_started')turn.modelStarted=true;
    if(phase==='tool_started'&&Object.hasOwn(names,tool))turn.tools.add(tool);
    if(phase==='tool_finished')turn.tools.delete(tool);
    if(['model_started','tool_started','tool_finished'].includes(phase))showRunningActivity(turn);
    const state=Object.hasOwn(names,tool)?$('tools').querySelector(`[data-tool="${tool}"] span`):null;
    if(state){state.textContent=t(phase==='tool_started'?'working':service.tools[tool]?.state||'configured');state.classList.toggle('busy',phase==='tool_started');}
   }else if(data.result)result=data.result;
   else if(data.error)result=publicFailure(data);
  });
  if(result){
   await presentResponse(result,turn);
   if(!result.error&&$('message').value.trim()===message)$('message').value='';
   if(result.generated){modelHistory.push({role:'user',content:message.slice(0,2000)},{role:'assistant',content:result.generated.text.slice(0,2000)});while(modelHistory.length>8||modelHistory.reduce((n,m)=>n+m.content.length,0)>10000)modelHistory.shift();}
  }
 }catch(error){if(turn.controller.signal.aborted)stopped(turn);else showError({error:error.name==='TimeoutError'||error.name==='AbortError'?'provider_timeout':'network_error'});}finally{endTurn(turn);$('remove-file').click();$('isolation-consent').checked=false;}
};
let permissionStorage;try{permissionStorage=globalThis.localStorage;}catch{}
const locationMode=$('location-mode'),locationTester=$('location-browser-test');
let permissionCheck,permissionResult;
locationMode.value=readLocationMode(permissionStorage);
function renderLocationTester(){
 const fa=locale==='fa',status=$('location-browser-status');
 locationTester.disabled=locationMode.value==='off'||!!permissionCheck;
 status.hidden=!permissionResult;
 status.textContent=permissionResult==='checking'?(fa?'در حال بررسی مجوز مرورگر…':'Checking browser permission…'):
  permissionResult==='verified'?(fa?'مرورگر اجازه داد. در این بررسی موقعیتت ارسال یا ذخیره نشد.':'Browser access worked. This check did not send or save your location.'):
  permissionResult?positionHelp(permissionResult,fa):'';
}
function cancelPendingLocation(){
 if(activeTurn?.localContext)activeTurn.controller.abort();
 permissionCheck?.abort();
 permissionCheck=null;permissionResult=null;
}
locationMode.onchange=()=>{
 cancelPendingLocation();
 saveLocationMode(permissionStorage,locationMode.value);
 renderLocationTester();
};
window.addEventListener('storage',event=>{
 if(event.key!==locationModeKey&&event.key!==null)return;
 cancelPendingLocation();
 locationMode.value=readLocationMode(permissionStorage);
 renderLocationTester();
});
locationTester.onclick=async()=>{
 if(locationMode.value==='off'||permissionCheck)return;
 const controller=new AbortController();
 permissionCheck=controller;permissionResult='checking';
 let reason='position-unavailable';
 const attempt=locateOnce({geolocation:navigator.geolocation,signal:controller.signal,onFailure:value=>{reason=value;}});
 renderLocationTester();
 // This diagnostic deliberately consumes only a yes/no result; no location value leaves the page.
 const successful=!!await attempt;
 if(permissionCheck!==controller||controller.signal.aborted)return;
 permissionCheck=null;permissionResult=successful?'verified':reason;
 if(!successful&&reason==='browser-blocked'&&locationMode.value==='always')rememberLocationAsAsk();
 renderLocationTester();
};
function rememberLocationAsAsk(){
 saveLocationMode(permissionStorage,'ask');locationMode.value='ask';
}
const saved=readPermissions(permissionStorage);
for(const [name,id]of Object.entries(permissionInputs)){$(id).checked=saved[name];$(id).onchange=()=>savePermissions(permissionStorage,Object.fromEntries(Object.entries(permissionInputs).map(([k,v])=>[k,$(v).checked])));}
$('revoke-permissions').onclick=()=>{$('build-share-code').checked=false;$('isolation-consent').checked=false;$('free-fallback-consent').checked=false;revokePermissions(permissionStorage);locationMode.value='off';locationMode.onchange();for(const id of Object.values(permissionInputs))$(id).checked=false;};
$('mode').onchange=()=>switchMode($('mode').value);
$('mode-toggle').addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();$('mode-picker').open=true;$(activeMode==='build'?'build-tab':activeMode==='worker'?'workspace-tab':'chat-tab').focus();}});
for(const [index,id]of ['chat-tab','build-tab','workspace-tab'].entries())$(id).addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const ids=['chat-tab','build-tab','workspace-tab'];$(ids[event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowDown'?1:2))%3]).focus();}});
$('chat-tab').onclick=()=>switchMode('chat');$('workspace-tab').onclick=()=>switchMode('worker');$('build-tab').onclick=()=>switchMode('build');
document.addEventListener('pointerdown',event=>{if(!$('mode-picker').contains(event.target))$('mode-picker').open=false;});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('mode-picker').open){$('mode-picker').open=false;$('mode-toggle').focus();}});
$('workspace-tool').onchange=()=>{thinkingEnabled=false;$('tool').value=$('workspace-tool').value;if(!['auto','gta_guard','file_sandbox'].includes($('tool').value))$('remove-file').click();$('isolation-consent').checked=false;translate();};
$('tool').onchange=()=>{$('workspace-tool').value=$('tool').value;if(!['auto','gta_guard','file_sandbox'].includes($('tool').value))$('remove-file').click();$('isolation-consent').checked=false;translate();};
function rememberLocalModel(){const model=$('model').value;if(Object.hasOwn(localModels,model))try{localStorage.setItem('malguard.ai.localModel.v1',model);}catch{}}
$('thinking-toggle').onclick=()=>{if($('thinking-toggle').disabled||busy)return;thinkingEnabled=!thinkingEnabled;renderStatus();};
$('workspace-model').onchange=()=>{thinkingEnabled=false;renderStatus();};
$('model').onchange=()=>{if($('model').value==='__desktop'){$('model').value=lastSelectedModel;openDesktopModels();return;}if($('model').value==='__downloads'){$('model').value=lastSelectedModel;void offerLocalModels();return;}modelChosen=true;thinkingEnabled=false;rememberLocalModel();renderStatus();};
for(const button of document.querySelectorAll('[data-prompt]'))button.onclick=()=>{
 if(busy)return;
 $('tool').value='auto';
 if(button.dataset.prompt==='file'){$('file').click();return;}
 switchMode(button.dataset.prompt==='chat'?'chat':'worker');
 $('message').value=t(button.dataset.prompt==='chat'?'chatPrompt':'websitePrompt');
 translate();$('message').focus();
};
for(const m of Object.values(desktopModels)){const option=el('option',`${m.label} · ~${m.downloadGB} GB`);option.value=m.id;$('desktop-model').append(option);}
async function checkLocalDevice(){localCapabilityReason='checking';localReady=false;renderStatus();const result=await localCapabilityDetails();localReady=result.ready;localCapabilityReason=result.reason;renderStatus();}
$('retry-local-capability').onclick=()=>{void checkLocalDevice();};
$('open-downloads').onclick=()=>{if(!busy)$('download-hub').showModal();};$('hub-browser').onclick=()=>{$('download-hub').close();void offerLocalModels();};$('hub-desktop').onclick=()=>{$('download-hub').close();openDesktopModels();};$('copy-desktop-command').onclick=async()=>{try{await navigator.clipboard.writeText(desktopModels[$('desktop-model').value].command);$('copy-desktop-command').textContent=t('commandCopied');}catch{$('desktop-command').focus();}};
$('desktop-model').onchange=updateDesktopInfo;for(const field of ['desktop-ram-gb','desktop-free-gb','desktop-gpu-gb'])$(field).addEventListener('input',updateDesktopInfo);$('manage-desktop-models').onclick=openDesktopModels;$('desktop-connect').onclick=connectDesktop;
$('desktop-download').onclick=downloadDesktop;
$('desktop-cancel-download').onclick=()=>{desktopDownloadController?.abort(new DOMException('Cancelled by user','AbortError'));desktopChat.stop();};
installExperienceV2();
translate();
renderStatus();
void bootAssistant();
async function bootAssistant(){
 const entry=resolveAccountEntry();
 const device=checkLocalDevice();
 const serviceLoad=loadCloudStatus();
 await Promise.all([entry,device,serviceLoad,loadCFModels()]);
 await loadAccountUsage();
 renderStatus();
}
async function loadAccountUsage(){
 if(!cfQuotaEnabled||!account.getToken())return;
 const token=account.getToken();
 try{const usage=await fetchCFUsage({sessionToken:token,signal:AbortSignal.timeout(6000)});if(account.getToken()===token){accountUsage=usage;usageView.confirmed();renderStatus();}}catch{ /* Never replace unconfirmed usage with zero. */ }
}
async function loadCFModels(){
 if(cfCatalogLoading)return;
 cfCatalogLoading=true;cfCatalogLastAttempt=Date.now();
 try{
  // A single transient error in Safari standalone must not strand all 22 model choices.
  for(let attempt=0;attempt<2;attempt++){
   try{
    const fresh=await fetchCFModels({signal:AbortSignal.timeout(8500)});
    cfModels=fresh;cfQuotaEnabled=fresh.accountQuotaEnabled===true;cfNativeWebAvailable=fresh.modelInvokedSearch===true;mediaCaps=mediaFromCatalog(fresh);cfThinkingByMode={chat:fresh.thinkingByMode?.chat===true,work:fresh.thinkingByMode?.work===true,code:fresh.thinkingByMode?.code===true};cfCatalogError=false;
    break;
   }catch{
    cfCatalogError=true;
    if(attempt===1){cfModels=unavailableCFModels();cfQuotaEnabled=false;cfNativeWebAvailable=false;mediaCaps={analyze:false,generate:false};cfThinkingByMode={chat:false,work:false,code:false};thinkingEnabled=false;}
    else await new Promise(resolve=>setTimeout(resolve,400));
   }
  }
 }finally{
  cfCatalogLoading=false;
  if(!modelChosen&&cfModels.length&&!cfModels.some(m=>m.id===$('model').value&&m.available))$('model').value=activeMode==='build'?CF_DEFAULTS.code:CF_DEFAULTS.chat;
  renderStatus();
  if(cfQuotaEnabled&&account.getToken())void loadAccountUsage();
 }
}
async function loadCloudStatus(){
 serviceLoading=true;renderStatus();
 try{for(let attempt=0;attempt<2;attempt++){try{const r=await fetch(apiUrl('status'),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('unavailable');const next=await r.json();if(!next||typeof next!=='object'||!next.model)throw new Error('invalid_status');service=next;return;}catch{}}service=undefined;}
 finally{serviceLoading=false;renderStatus();}
}
async function retryCloudConnections(){
 if(cfCatalogLoading||serviceLoading)return;
 const button=$('retry-cloud');button.disabled=true;
 try{await Promise.allSettled([loadCFModels(),loadCloudStatus()]);}
 finally{button.disabled=false;renderStatus();}
}
$('retry-cloud').onclick=()=>{void retryCloudConnections();};
const refreshOnReturn=()=>{
 if((cfCatalogError||(!service&&!serviceLoading&&!cfModels.some(m=>m.available)))&&!cfCatalogLoading&&!serviceLoading&&Date.now()-cfCatalogLastAttempt>=5000)void retryCloudConnections();
};
window.addEventListener('online',refreshOnReturn);
window.addEventListener('pageshow',refreshOnReturn);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOnReturn();});
async function resolveAccountEntry(){
 if(account.usesProductionAuth())return quietRestore();
 try{const status=await Promise.race([account.authStatus(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),1200))]);if(status?.configured===true&&status?.persistentAccounts===true){return quietRestore();}}catch{}
 document.body.classList.remove('auth-required');const gate=$('entry-gate');if(gate)gate.hidden=true;
}


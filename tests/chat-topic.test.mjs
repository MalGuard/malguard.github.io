import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesChat,normalizeChatSearch,suggestChatTitle} from '../ai/chat-topic.mjs';
const u=text=>({role:'user',text}),a=text=>({role:'assistant',text});
test('meaningful completed conversation determines title, not a greeting',()=>{
 assert.equal(suggestChatTitle([u('سلام، خوبی؟'),a('سلام!')]),'');
 assert.equal(suggestChatTitle([u('Hi, how are you?'),a('Hi!')]),'');
 assert.equal(suggestChatTitle([u('سلام'),a('سلام!'),u('لطفاً هواشناسی تهران رو توضیح بده')]),'راهنما: هواشناسی تهران');
 assert.equal(suggestChatTitle([u('Explain synthetic persistence')]),'');
 assert.equal(suggestChatTitle([u('Explain synthetic persistence'),a('A synthetic answer')]),'Guide: synthetic persistence');
 assert.equal(suggestChatTitle([u('Please https://example.com'),a('An answer')]),'');
});
test('Persian greeting with a style instruction does not become an unrelated title',()=>{
 assert.equal(suggestChatTitle([u('سلام، حالت چطوره؟ فقط یک جملهٔ کوتاه فارسی بگو.'),a('سلام!')]),'');
 assert.equal(suggestChatTitle([u('سلام، حالت چطوره؟ فقط یک جملهٔ کوتاه فارسی بگو.'),a('سلام!'),u('احتمال برداشتن توپ آبی چقدر است؟'),a('دو سوم')]),'احتمال برداشتن توپ آبی چقدر است');
});
test('search finds both roles and normalizes common Persian keyboard variants',()=>{
 const chat={title:'A different title',messages:[u('كِتاب‌هاي ۱۴۰۵'),a('Go to Chapter Seven')]};
 for(const query of ['کتاب','کتاب های 1405','chapter SEVEN','different title','کتاب seven'])
  assert.ok(matchesChat(chat,normalizeChatSearch(query)),query);
 assert.equal(matchesChat(chat,normalizeChatSearch('chapter eight')),false);
});

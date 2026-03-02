/**
 * Caption Craft - AI Social Media Caption Generator
 * Supports OpenAI and Groq (free tier)
 */

const STORAGE_KEYS = {
  apiKey: 'captioncraft_api_key',
  provider: 'captioncraft_provider',
  pro: 'captioncraft_pro',
  history: 'captioncraft_history',
  dailyUsage: 'captioncraft_daily_usage',
  paymentUrl: 'captioncraft_payment_url',
};

const FREE_DAILY_LIMIT = 3;

const API_CONFIG = {
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
  },
};

function $(sel, root = document) {
  return root.querySelector(sel);
}

function isPro() {
  // Pro can only be granted after verified payment (requires backend).
  // Never trust localStorage for Pro - clear any stale value.
  return false;
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getDailyUsage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.dailyUsage);
    const data = raw ? JSON.parse(raw) : {};
    const today = getTodayKey();
    if (data.date !== today) return 0;
    return data.count || 0;
  } catch {
    return 0;
  }
}

function incrementDailyUsage() {
  const today = getTodayKey();
  const count = getDailyUsage();
  localStorage.setItem(STORAGE_KEYS.dailyUsage, JSON.stringify({ date: today, count: count + 1 }));
}

function updateProUI() {
  const pro = isPro();
  const proOpts = document.querySelectorAll('.pro-only');
  proOpts.forEach((el) => el.style.display = pro ? '' : 'none');
  if (!pro) {
    $('#platform-select').value = 'instagram';
  }
  $('#btn-pro-nav').textContent = pro ? 'Pro ✓' : 'Pro';
  $('#btn-pro-nav').classList.toggle('active', pro);
  $('#btn-upgrade').hidden = pro;
  $('#pro-badge').hidden = !pro;
  $('#free-badge').hidden = pro;
  updateUsageDisplay();
}

function updateUsageDisplay() {
  const wrap = $('#usage-display-wrap');
  const usageEl = $('#usage-display');
  if (!wrap || !usageEl) return;
  if (isPro()) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  const used = getDailyUsage();
  const left = Math.max(0, FREE_DAILY_LIMIT - used);
  usageEl.textContent = `${left} of ${FREE_DAILY_LIMIT} generations left today`;
}

function loadSettings() {
  const key = localStorage.getItem(STORAGE_KEYS.apiKey);
  const provider = localStorage.getItem(STORAGE_KEYS.provider) || 'openai';
  const paymentUrl = localStorage.getItem(STORAGE_KEYS.paymentUrl);
  $('#api-key').value = key || '';
  $('#api-provider').value = provider;
  $('#payment-url').value = paymentUrl || '';
}

function saveSettings() {
  const key = $('#api-key').value.trim();
  const provider = $('#api-provider').value;
  const paymentUrl = $('#payment-url').value.trim();
  if (key) localStorage.setItem(STORAGE_KEYS.apiKey, key);
  else localStorage.removeItem(STORAGE_KEYS.apiKey);
  localStorage.setItem(STORAGE_KEYS.provider, provider);
  if (paymentUrl) localStorage.setItem(STORAGE_KEYS.paymentUrl, paymentUrl);
  else localStorage.removeItem(STORAGE_KEYS.paymentUrl);
  closeModal();
  updateUpgradeModal();
}

function getPaymentUrl() {
  return localStorage.getItem(STORAGE_KEYS.paymentUrl) || '';
}

function updateUpgradeModal() {
  const url = getPaymentUrl();
  const btn = $('#btn-subscribe');
  const hint = $('#payment-hint');
  if (btn && hint) {
    if (url) {
      btn.disabled = false;
      btn.textContent = 'Subscribe — $9/month';
      hint.hidden = true;
    } else {
      btn.disabled = true;
      hint.hidden = false;
    }
  }
}

// Template-based captions (no API key required)
function generateTemplateCaptions(topic, platform, tone, length, includeHashtags, includeEmojis) {
  const openings = {
    casual: ['So excited about', 'Just wanted to share', 'Had to post this', 'Can\'t believe', 'Here we go'],
    professional: ['Pleased to announce', 'Excited to share', 'We\'re proud to present', 'Introducing', 'Launching'],
    funny: ['Plot twist:', 'No one:', 'Me:', 'POV:', 'When'],
    inspirational: ['Dream it. Do it.', 'Every journey begins', 'Believe in', 'Your next chapter:', 'Rise and'],
    witty: ['Plot twist:', 'Spoiler:', 'Hot take:', 'Unpopular opinion:', 'News flash:'],
    empathetic: ['We hear you.', 'You\'re not alone.', 'Together we', 'Here for you.', 'Sending love to'],
  };
  const emojis = ['✨', '🎉', '💫', '🔥', '💪', '🌟', '🙌', '❤️', '👏'];
  const words = topic.toLowerCase().split(/\s+/).filter(w => w.length > 4);
  const hashtagBases = words.length > 0 ? words : ['post', 'share', 'update'];
  const hashtags = includeHashtags
    ? hashtagBases.map(w => '#' + w.replace(/[^a-z0-9]/g, '')).filter(h => h.length > 3).slice(0, 4)
    : [];

  const proTones = { bold: ['No excuses.', 'Here\'s the thing:', 'Let\'s be real:', 'Straight up:', 'Facts:'], sarcastic: ['Oh great,', 'Surprise surprise,', 'Who would\'ve thought,', 'As if', 'Spoiler:'], friendly: ['Hey there!', 'Just wanted to share', 'So here\'s the thing', 'Quick update:', 'Hey everyone!'] };
  Object.assign(openings, proTones);
  const open = openings[tone] || openings.casual;
  const captions = [];
  const count = isPro() ? 5 : 3;

  for (let i = 0; i < count; i++) {
    const opener = open[Math.floor(Math.random() * open.length)];
    let text = `${opener} ${topic}`;
    if (includeEmojis) {
      const emoji = emojis[Math.floor(Math.random() * emojis.length)];
      text += ` ${emoji}`;
    }
    if (hashtags.length > 0) {
      text += '\n\n' + hashtags.join(' ');
    }
    if (length === 'long') {
      text += `\n\nThanks for being here. Drop a comment below!`;
    } else if (length === 'medium' && i === 1) {
      text += `\n\nWhat do you think?`;
    }
    captions.push(text.trim());
  }
  return captions;
}

function buildPrompt(topic, platform, tone, length, includeHashtags, includeEmojis) {
  const lengthGuide = {
    short: '1-2 sentences, under 100 characters',
    medium: '2-4 sentences, 100-200 characters',
    long: '4-6 sentences or a short paragraph, 200+ characters',
  };

  const count = isPro() ? 5 : 3;
  let instructions = `Generate ${count} different social media captions for the following post.`;
  instructions += `\n\nTopic/context: ${topic}`;
  instructions += `\n\nPlatform: ${platform}`;
  instructions += `\nTone: ${tone}`;
  instructions += `\nLength: ${lengthGuide[length]}`;
  if (includeHashtags) instructions += `\nInclude 3-5 relevant hashtags at the end.`;
  if (includeEmojis) instructions += `\nUse 1-3 emojis where they fit naturally.`;
  instructions += `\n\nReturn ONLY the ${count} captions, one per line. No numbering, bullets, or labels. Separate each caption with a blank line.`;
  return instructions;
}

async function generateCaptions() {
  const topic = $('#topic-input').value.trim();
  if (!topic) {
    alert('Please describe what your post is about.');
    return;
  }

  // Free plan: only Instagram
  if (!isPro() && $('#platform-select').value !== 'instagram') {
    const placeholder = $('#output-placeholder');
    const results = $('#output-results');
    placeholder.querySelector('p').textContent = 'Free plan supports Instagram only. Upgrade to Pro for all platforms.';
    placeholder.querySelector('.placeholder-hint').innerHTML =
      '<a href="#" id="open-upgrade-link">Upgrade to Pro</a>';
    placeholder.hidden = false;
    results.hidden = true;
    $('#open-upgrade-link')?.addEventListener('click', (e) => { e.preventDefault(); openUpgradeModal(); });
    return;
  }

  // Free plan: 3 generations per day
  if (!isPro() && getDailyUsage() >= FREE_DAILY_LIMIT) {
    const placeholder = $('#output-placeholder');
    const results = $('#output-results');
    placeholder.querySelector('p').textContent = `You've used all ${FREE_DAILY_LIMIT} free generations for today.`;
    placeholder.querySelector('.placeholder-hint').innerHTML =
      'Limit resets at midnight. <a href="#" id="open-upgrade-link">Upgrade to Pro</a> for unlimited.';
    placeholder.hidden = false;
    results.hidden = true;
    $('#open-upgrade-link')?.addEventListener('click', (e) => { e.preventDefault(); openUpgradeModal(); });
    return;
  }

  const apiKey = localStorage.getItem(STORAGE_KEYS.apiKey);
  const provider = localStorage.getItem(STORAGE_KEYS.provider) || 'openai';

  const btn = $('#btn-generate');
  const placeholder = $('#output-placeholder');
  const results = $('#output-results');
  const list = $('#captions-list');

  btn.classList.add('loading');
  btn.disabled = true;
  placeholder.hidden = false;
  results.hidden = true;
  list.innerHTML = '';

  const platform = $('#platform-select').value;
  const tone = $('#tone-select').value;
  const length = $('#length-select').value;
  const includeHashtags = $('#include-hashtags').checked;
  const includeEmojis = $('#include-emojis').checked;

  // No API key: use template-based captions
  if (!apiKey) {
    const captions = generateTemplateCaptions(topic, platform, tone, length, includeHashtags, includeEmojis);
    renderCaptions(captions);
    placeholder.hidden = true;
    results.hidden = false;
    if (isPro()) saveToHistory(topic, captions);
    if (!isPro()) incrementDailyUsage();
    updateUsageDisplay();
    btn.classList.remove('loading');
    btn.disabled = false;
    return;
  }

  const config = API_CONFIG[provider] || API_CONFIG.openai;
  const prompt = buildPrompt(topic, platform, tone, length, includeHashtags, includeEmojis);

  try {
    const res = await fetch(config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: 'system',
            content: 'You are a creative social media copywriter. Write engaging, platform-appropriate captions. Output only the captions, nothing else.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 800,
        temperature: 0.8,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const errMsg = errData.error?.message || errData.message || `API error: ${res.status}`;
      throw new Error(errMsg);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error('No response from AI');
    }

    // Parse captions (split by blank lines or double newlines)
    const rawCaptions = content
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    // If we got fewer than 3, try splitting by numbered items or single newlines
    let captions = rawCaptions;
    if (captions.length < 2) {
      captions = content
        .split(/\n/)
        .map((s) => s.replace(/^\d+[\.\)]\s*/, '').trim())
        .filter((s) => s.length > 10);
    }

    if (captions.length === 0) {
      captions = [content];
    }

    renderCaptions(captions);
    placeholder.hidden = true;
    results.hidden = false;
    if (isPro()) saveToHistory(topic, captions);
    if (!isPro()) incrementDailyUsage();
    updateUsageDisplay();
  } catch (err) {
    placeholder.querySelector('p').textContent = err.message || 'Failed to generate captions.';
    placeholder.querySelector('.placeholder-hint').textContent =
      'Check your API key and try again.';
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

function renderCaptions(captions) {
  const list = $('#captions-list');
  list.innerHTML = '';

  captions.forEach((caption) => {
    const item = document.createElement('div');
    item.className = 'caption-item';

    const editable = document.createElement('textarea');
    editable.className = 'caption-editable';
    editable.value = caption;
    editable.rows = 3;

    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.innerHTML = '⎘';
    copyBtn.title = 'Copy';
    copyBtn.onclick = () => copyToClipboard(editable.value, copyBtn);

    item.appendChild(editable);
    item.appendChild(copyBtn);
    list.appendChild(item);
  });
}

function copyToClipboard(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = '✓';
    btn.style.color = 'var(--accent)';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.style.color = '';
    }, 1500);
  });
}

function copyAllCaptions() {
  const editables = document.querySelectorAll('.caption-editable');
  const texts = Array.from(editables).map((el) => el.value.trim());
  const all = texts.join('\n\n---\n\n');
  navigator.clipboard.writeText(all).then(() => {
    const btn = $('#btn-copy-all');
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = orig), 2000);
  });
}

function openModal() {
  loadSettings();
  $('#modal-settings').classList.add('active');
}

function closeModal() {
  $('#modal-settings').classList.remove('active');
}

function clearApiKey() {
  $('#api-key').value = '';
  localStorage.removeItem(STORAGE_KEYS.apiKey);
}

function saveToHistory(topic, captions) {
  try {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.history) || '[]');
    history.unshift({ topic, captions, timestamp: Date.now() });
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 20)));
  } catch {}
}

function openUpgradeModal() {
  $('#modal-upgrade').classList.add('active');
}

function closeUpgradeModal() {
  $('#modal-upgrade').classList.remove('active');
}

document.addEventListener('DOMContentLoaded', () => {
  // Clear any stale Pro from localStorage (no payment verification = no Pro)
  localStorage.removeItem(STORAGE_KEYS.pro);
  updateProUI();
  updateUpgradeModal();
  $('#btn-generate').addEventListener('click', generateCaptions);
  $('#btn-copy-all').addEventListener('click', copyAllCaptions);

  $('#btn-settings').addEventListener('click', openModal);
  $('#btn-pro-nav').addEventListener('click', (e) => { e.preventDefault(); document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }); });
  $('#btn-upgrade').addEventListener('click', openUpgradeModal);
  $('#btn-subscribe').addEventListener('click', goToCheckout);
  $('#btn-close-upgrade').addEventListener('click', closeUpgradeModal);
  $('#modal-upgrade .modal-backdrop').addEventListener('click', closeUpgradeModal);
  $('#modal-settings .modal-backdrop').addEventListener('click', closeModal);
  $('#modal-settings .btn-close').addEventListener('click', closeModal);
  $('#btn-save-settings').addEventListener('click', saveSettings);
  $('#btn-clear-key').addEventListener('click', clearApiKey);

  $('#topic-input').addEventListener('input', () => {
    $('#char-count').textContent = $('#topic-input').value.length;
  });
});

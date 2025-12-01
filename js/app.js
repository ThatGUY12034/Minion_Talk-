// js/app.js

const inputText = document.getElementById('inputText');
const translateBtn = document.getElementById('translateBtn');
const outputText = document.getElementById('outputText');
const status = document.getElementById('status');
const useApiCheckbox = document.getElementById('useApi');

const API_BASE = 'https://api.funtranslations.com/translate/minion.json'; 
// You can use GET: https://api.funtranslations.com/translate/minion.json?text=hello
// Or POST to the same endpoint with form body: text=...

translateBtn.addEventListener('click', () => {
  const text = inputText.value.trim();
  if (!text) {
    outputText.textContent = 'Please enter some text to translate.';
    return;
  }
  outputText.textContent = 'Translating...';
  status.textContent = '';

  if (useApiCheckbox.checked) {
    callFunTranslations(text)
      .then(result => displayResult(result))
      .catch(err => {
        // If API failed (rate limit, CORS, network), use fallback
        console.warn("API failed, using local fallback.", err);
        status.textContent = 'API failed or rate-limited — using local fallback.';
        const fallback = localMinionTranslate(text);
        displayResult(fallback);
      });
  } else {
    // Local only
    status.textContent = 'Using local fallback translator (no external API).';
    const fallback = localMinionTranslate(text);
    displayResult(fallback);
  }
});

function displayResult(text){
  outputText.textContent = text;
}

// Call FunTranslations API (returns Promise<string>)
async function callFunTranslations(text) {
  // Use GET for simplicity (note: very long text can break URL length)
  // We'll use POST to be safe.
  const form = new URLSearchParams();
  form.append('text', text);

  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
      // If you have an API key, add X-Funtranslations-Api-Secret header here:
      // 'X-Funtranslations-Api-Secret': 'YOUR_API_KEY'
    },
    body: form.toString()
  });

  if (!res.ok) {
    // funtranslations returns 429 when rate limit exceeded
    const body = await res.text();
    throw new Error(`API error ${res.status}: ${body}`);
  }

  const json = await res.json();
  // The JSON structure: { success: {...}, contents: { translated: "...", text: "...", translation: "minion" } }
  if (json && json.contents && json.contents.translated) {
    return json.contents.translated;
  } else {
    throw new Error('Unexpected API response format');
  }
}

/* ======================
   Local fallback translator
   simple heuristic-based fun transform
   not perfect Minion-speak, but playful
   ====================== */

function localMinionTranslate(input) {
  // 1) basic word mapping (small playful dictionary)
  const map = {
    hello: 'bello',
    hi: 'bello',
    yes: 'si',
    no: 'nope',
    friend: 'fruendo',
    banana: 'banana!',
    food: 'nom-nom',
    boy: 'gelato-boy',
    girl: 'gelato-girl',
    love: 'para tu',
    thanks: 'tank yu',
    thank: 'tank',
    please: 'por favor',
    goodbye: 'bye-bye',
    good: 'ga-ga',
    bad: 'uh-oh'
  };

  // 2) simple replacements
  // lowercase, split, map words keeping punctuation
  const words = input.split(/(\s+|[,.!?;:]+)/);

  const transformed = words.map(token => {
    const t = token.toLowerCase();
    if (map[t]) return preserveCase(token, map[t]);

    // small playful suffix rules
    // append " banana!" after food-related words
    if (t.match(/eat|food|hungry|hungry!/)) return preserveCase(token, 'nom-nom banana');

    // exclamations add "BEE-do!"
    if (token.endsWith('!')) return token.replace(/!+$/, '') + ' bello!';

    // default small tweaks
    let out = token;
    // replace 'ing' -> 'in' (Minion-ish)
    out = out.replace(/ing\b/gi, 'in');
    // replace 'er' endings with 'ar' sometimes
    out = out.replace(/er\b/gi, 'ar');
    return out;
  }).join('');

  // add some Minion words sprinkled
  const sprinkle = [' banana!', ' bello!', ' la la!'];
  const rand = Math.floor(Math.random() * sprinkle.length);
  return transformed + sprinkle[rand];
}

// keep capitalization pattern of original token
function preserveCase(orig, replacement) {
  if (orig.toUpperCase() === orig) return replacement.toUpperCase();
  if (orig[0] && orig[0].toUpperCase() === orig[0]) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}
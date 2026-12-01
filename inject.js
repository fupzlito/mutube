// Add TizenTube script to the page. Don't inject more than once.
//
// Restore 4k support by hooking window.MediaSource.isTypeSupported to remove the height/width parameters.
// I am not actually sure why this works since isTypeSupported still returns false for VP09 codecs.
// YouTube does detect spoofing by checking nonsensical values for height/width so maybe that affects something?
// HDR still does not work, but at least 4k works now.
//
(function () {
if (document.mutube) return;
document.mutube = true;

function forceFullAnimations(env) {
  if (!env || typeof env !== 'object') return;
  if (!env.flags) env.flags = {};
  env.flags.steel_limited_animation = false;
  env.flags.force_full_animation = true;
  env.flags.force_memory_saving_mode = false;
  if (!env.feature_switches) env.feature_switches = {};
  env.feature_switches.enable_animation = true;
  env.feature_switches.enable_memory_saving_mode = false;
  env.feature_switches.supports_lottie_animations = true;
}

try {
  var _env = window.environment;
  forceFullAnimations(_env);
  Object.defineProperty(window, 'environment', {
    configurable: true,
    enumerable: true,
    get: function () { return _env; },
    set: function (val) {
      forceFullAnimations(val);
      _env = val;
    }
  });

  var _tc = window.tectonicConfig;
  function patchTectonic(tc) {
    if (!tc || typeof tc !== 'object') return;
    if (!tc.featureSwitches) tc.featureSwitches = {};
    tc.featureSwitches.enableAnimation = true;
    tc.featureSwitches.supportsLottieAnimations = true;
    tc.featureSwitches.isLimitedMemory = false;
    tc.featureSwitches.isLimitedAnimation = false;
  }
  patchTectonic(_tc);
  Object.defineProperty(window, 'tectonicConfig', {
    configurable: true,
    enumerable: true,
    get: function () { return _tc; },
    set: function (val) {
      patchTectonic(val);
      _tc = val;
    }
  });
} catch (e) {}

// Cobalt goes straight from readyState "loading" to "complete" without ever firing
// DOMContentLoaded. TizenTube is injected while still "loading", so its modules that
// wait for that event (player buttons incl. Speed Controls, extra subtitles) never
// start. Fire it ourselves at load if Cobalt didn't. Dispatched on document and
// window separately (non-bubbling) so listeners on either get it exactly once.
var dclFired = false;
document.addEventListener('DOMContentLoaded', function () { dclFired = true; });
window.addEventListener('load', function () {
  if (dclFired) return;
  document.dispatchEvent(new Event('DOMContentLoaded'));
  window.dispatchEvent(new Event('DOMContentLoaded'));
});

var script = document.createElement('script');
script.src = "https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=" + Date.now();
script.async = true;
document.head.appendChild(script);

const originalIsTypeSupported = window.MediaSource.isTypeSupported.bind(window.MediaSource);

window.MediaSource.isTypeSupported = function(mimeType) {
  const parts = mimeType
    .split(';')
    .map(part => part.trim())
    .filter(part => part);

  const filtered = parts.filter(part => {
    return !(part.startsWith('width=') || part.startsWith('height='));
  });

  const cleaned = filtered.join('; ');
  return originalIsTypeSupported(cleaned);
};
})();

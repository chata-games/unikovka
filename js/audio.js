(function () {
  "use strict";
  var ctx = null;
  var muted = false;
  var heartbeatTimer = null;

  function ensure() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function setMuted(value) {
    muted = !!value;
    if (muted) stopHeartbeat();
  }

  function tone(freq, dur, type, gain, when) {
    if (muted) return;
    var c = ensure();
    var t = when || c.currentTime;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function noise(dur, gain, filterFreq) {
    if (muted) return;
    var c = ensure();
    var size = Math.max(1, Math.floor(c.sampleRate * dur));
    var buffer = c.createBuffer(1, size, c.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource();
    var g = c.createGain();
    var f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = filterFreq || 900;
    g.gain.setValueAtTime(gain || 0.06, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  var AudioFX = {
    unlock: ensure,
    setMuted: setMuted,
    tap: function () { tone(180, 0.06, "triangle", 0.035); },
    creak: function () { tone(150, 0.32, "sawtooth", 0.045); tone(95, 0.28, "triangle", 0.035); },
    crash: function () { noise(0.42, 0.14, 420); tone(70, 0.22, "sawtooth", 0.11); },
    blip: function () { tone(740, 0.08, "sine", 0.06); setTimeout(function(){ tone(980, 0.09, "sine", 0.05); }, 70); },
    cash: function () { tone(1050, 0.08, "square", 0.055); setTimeout(function(){ tone(1500, 0.12, "triangle", 0.06); }, 90); },
    horn: function () { tone(420, 0.28, "square", 0.08); setTimeout(function(){ tone(360, 0.22, "square", 0.07); }, 170); },
    engine: function () { tone(85, 0.18, "sawtooth", 0.025); },
    alarm: function () {
      for (var i = 0; i < 8; i++) setTimeout(function(){ tone(1250, 0.12, "square", 0.08); }, i * 180);
    },
    jingle: function () {
      [523, 659, 784, 1046].forEach(function(f, i){ setTimeout(function(){ tone(f, 0.16, "triangle", 0.065); }, i * 130); });
    },
    heartbeat: function (on) {
      if (!on || muted) return stopHeartbeat();
      if (heartbeatTimer) return;
      heartbeatTimer = setInterval(function () { tone(72, 0.09, "sine", 0.08); setTimeout(function(){ tone(68, 0.11, "sine", 0.07); }, 120); }, 720);
    }
  };

  function stopHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  window.AudioFX = AudioFX;
}());

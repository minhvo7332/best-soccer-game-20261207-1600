// 10-hud.js — the DOM scoreboard, clock, stamina bar, mode label and
// big centre flashes (GOAL! / VOLLEY! / FULL TIME).
export class HUD {
  constructor() {
    this.el = {
      scoreHome: document.getElementById('scoreHome'),
      scoreAway: document.getElementById('scoreAway'),
      clock: document.getElementById('clock'),
      half: document.getElementById('halfLabel'),
      stamina: document.getElementById('staminaFill'),
      flash: document.getElementById('flash'),
      menu: document.getElementById('menu'),
      mode: document.getElementById('mode'),
      modeSub: document.getElementById('modeSub'),
      status: document.getElementById('status'),
    };
    this.flashTimer = 0;
  }

  fmtClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  update(match) {
    this.el.scoreHome.textContent = match.score.home;
    this.el.scoreAway.textContent = match.score.away;
    this.el.clock.textContent = this.fmtClock(match.clock);
    if (match.mode === 'drill') {
      this.el.half.textContent = 'DRILL · ' + match.drillScore + ' PTS';
    } else {
      this.el.half.textContent = match.clock > 90 ? '1ST HALF' : '2ND HALF';
    }
    const p = match.controlled;
    this.el.stamina.style.width = Math.round(p ? p.stamina : 100) + '%';
    if (this.flashTimer > 0) {
      this.flashTimer -= 1 / 60;
      if (this.flashTimer <= 0) this.el.flash.classList.remove('show');
    }
  }

  flash(html, seconds = 1.6) {
    this.el.flash.innerHTML = html;
    this.el.flash.classList.add('show');
    this.flashTimer = seconds;
  }

  showMenu(show) { this.el.menu.style.display = show ? 'flex' : 'none'; }

  setMode(mode) {
    if (mode === 'drill') {
      this.el.mode.innerHTML = '<b>VOLLEY DRILL</b> · 60s · targets in the goal<br><span id="modeSub">Volley the crosses into the rings. 50 pts each.</span>';
    } else {
      this.el.mode.innerHTML = '<b>STREET MATCH</b> · 5v5 · 3:00<br><span id="modeSub">First to the whistle wins. Volley the crosses.</span>';
    }
  }

  announce(text) { this.el.status.textContent = text; }
}

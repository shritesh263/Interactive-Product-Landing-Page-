/**
 * SUND L-01 Interactive Product Landing Page
 * Handles real-time optical dimming, Kelvin color interpolation,
 * rotary dial physics, product anatomy inspection, and bag drawer state.
 */

(function () {
  'use strict';

  const BASE_PRICE = 240;
  const FINISH_DOT_COLORS = {
    aluminum: '#D2CEC6',
    obsidian: '#272725',
    chalk: '#F1EFE9',
    signal: '#D64927'
  };

  const state = {
    isOn: true,
    brightness: 78,
    lastActiveBrightness: 78,
    kelvin: 3200,
    finish: 'aluminum',
    finishLabel: 'Raw Aluminum',
    cord: 'Charcoal Linen',
    cordExtra: 0,
    room: 'night',
    bag: []
  };

  // DOM Elements
  const root = document.documentElement;
  const heroStage = document.getElementById('heroStage');
  const studioCard = document.getElementById('studioCard');

  const stageStatusTag = document.getElementById('stageStatusTag');
  const heroPowerBtn = document.getElementById('heroPowerBtn');
  const heroPowerText = document.getElementById('heroPowerText');
  const heroBrightnessRange = document.getElementById('heroBrightnessRange');
  const heroBrightnessVal = document.getElementById('heroBrightnessVal');
  const heroFinishLabel = document.getElementById('heroFinishLabel');

  const studioBeamReadout = document.getElementById('studioBeamReadout');
  const dialPercentLabel = document.getElementById('dialPercentLabel');
  const rotaryKnob = document.getElementById('rotaryKnob');
  const knobCap = document.getElementById('knobCap');
  const dialTapBtn = document.getElementById('dialTapBtn');

  const kelvinRange = document.getElementById('kelvinRange');
  const kelvinValueLabel = document.getElementById('kelvinValueLabel');
  const telemetryLumens = document.getElementById('telemetryLumens');
  const telemetryWatts = document.getElementById('telemetryWatts');
  const sampleBookBody = document.getElementById('sampleBookBody');

  const orderFinishDot = document.getElementById('orderFinishDot');
  const orderSummaryText = document.getElementById('orderSummaryText');
  const orderPrice = document.getElementById('orderPrice');
  const orderForm = document.getElementById('orderForm');

  const openBagBtn = document.getElementById('openBagBtn');
  const closeBagBtn = document.getElementById('closeBagBtn');
  const bagBackdrop = document.getElementById('bagBackdrop');
  const bagDrawer = document.getElementById('bagDrawer');
  const bagCount = document.getElementById('bagCount');
  const bagItemsContainer = document.getElementById('bagItemsContainer');
  const bagSubtotal = document.getElementById('bagSubtotal');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const checkoutConfirm = document.getElementById('checkoutConfirm');

  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterEmail = document.getElementById('newsletterEmail');
  const newsletterMsg = document.getElementById('newsletterMsg');

  /**
   * Maps Kelvin (2700K - 5000K) to a perceptual RGB beam color and emitter hex.
   */
  function kelvinToColor(kelvin) {
    const t = Math.min(1, Math.max(0, (kelvin - 2700) / (5000 - 2700)));
    // 2700K warm amber -> 5000K clean daylight
    const r = Math.round(255 - t * 25);
    const g = Math.round(200 + t * 44);
    const b = Math.round(135 + t * 120);
    return {
      rgb: `${r}, ${g}, ${b}`,
      hex: `rgb(${r}, ${g}, ${b})`
    };
  }

  /**
   * Applies optical, finish, and telemetry updates across the page.
   */
  function renderLampState() {
    const effectiveBrightness = state.isOn ? state.brightness : 0;
    // Logarithmic-like optical response so low brightness still feels present
    const opticalNorm = effectiveBrightness === 0
      ? 0
      : Math.pow(effectiveBrightness / 100, 1.35);

    const { rgb, hex } = kelvinToColor(state.kelvin);

    root.style.setProperty('--lamp-opacity', opticalNorm.toFixed(3));
    root.style.setProperty('--lamp-rgb', rgb);
    root.style.setProperty('--lamp-emitter', state.isOn && state.brightness > 0 ? hex : '#949088');

    // Finish attributes
    heroStage.setAttribute('data-finish', state.finish);
    studioCard.setAttribute('data-finish', state.finish);
    studioCard.setAttribute('data-room', state.room);

    // Status labels & power button
    const statusLabel = state.isOn && state.brightness > 0
      ? `ON · ${state.brightness}% · ${state.kelvin}K`
      : 'OFF · STANDBY';

    stageStatusTag.textContent = statusLabel;
    heroPowerBtn.setAttribute('aria-pressed', String(state.isOn && state.brightness > 0));
    heroPowerText.textContent = state.isOn && state.brightness > 0 ? 'Lamp On' : 'Lamp Off';

    // Sliders & Dial rotation (-135deg to +135deg)
    heroBrightnessRange.value = String(effectiveBrightness);
    heroBrightnessVal.textContent = `${effectiveBrightness}%`;
    dialPercentLabel.textContent = `${effectiveBrightness}%`;
    rotaryKnob.setAttribute('aria-valuenow', String(effectiveBrightness));

    const dialAngle = -135 + (effectiveBrightness / 100) * 270;
    knobCap.style.transform = `rotate(${dialAngle.toFixed(1)}deg)`;

    kelvinRange.value = String(state.kelvin);
    kelvinValueLabel.textContent = `${state.kelvin}K`;

    // Telemetry calculations (850 lm max, 9.8 W max)
    const lumens = Math.round((effectiveBrightness / 100) * 850);
    const watts = ((effectiveBrightness / 100) * 9.8).toFixed(1);
    telemetryLumens.textContent = `${lumens} lm`;
    telemetryWatts.textContent = `${watts} W`;
    studioBeamReadout.textContent = `${lumens} LM · ${state.kelvin}K`;

    // Sample reading legibility in dark room
    if (state.room === 'night') {
      sampleBookBody.style.opacity = String(0.28 + opticalNorm * 0.72);
    } else {
      sampleBookBody.style.opacity = '1';
    }

    syncPresetPills();
    syncFinishUI();
  }

  function syncFinishUI() {
    heroFinishLabel.textContent = state.finishLabel;

    document.querySelectorAll('.swatch').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.finish === state.finish);
    });

    document.querySelectorAll('#orderFinishOptions .option-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.finish === state.finish);
    });

    orderFinishDot.style.background = FINISH_DOT_COLORS[state.finish] || '#D2CEC6';
    orderSummaryText.textContent = `${state.finishLabel} · ${state.cord} Cord`;
    orderPrice.textContent = `$${BASE_PRICE + state.cordExtra}`;
  }

  function syncPresetPills() {
    document.querySelectorAll('.preset-pill').forEach((pill) => {
      const bMatch = Number(pill.dataset.brightness) === state.brightness;
      const kMatch = Number(pill.dataset.kelvin) === state.kelvin;
      pill.classList.toggle('is-active', state.isOn && bMatch && kMatch);
    });
  }

  function setBrightness(value) {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    state.brightness = clamped;
    if (clamped > 0) {
      state.isOn = true;
      state.lastActiveBrightness = clamped;
    } else {
      state.isOn = false;
    }
    renderLampState();
  }

  function toggleLampPower() {
    if (state.isOn && state.brightness > 0) {
      state.lastActiveBrightness = state.brightness;
      state.isOn = false;
    } else {
      state.isOn = true;
      state.brightness = state.lastActiveBrightness > 0 ? state.lastActiveBrightness : 65;
    }
    renderLampState();
  }

  function setFinish(finish, label) {
    state.finish = finish;
    state.finishLabel = label;
    syncFinishUI();
  }

  // Hero & Studio Power / Slider Controls
  heroPowerBtn.addEventListener('click', toggleLampPower);
  dialTapBtn.addEventListener('click', toggleLampPower);

  heroBrightnessRange.addEventListener('input', (e) => {
    setBrightness(Number(e.target.value));
  });

  kelvinRange.addEventListener('input', (e) => {
    state.kelvin = Number(e.target.value);
    renderLampState();
  });

  // Finish Swatches (Hero + Configurator synced)
  document.querySelectorAll('.swatch, #orderFinishOptions .option-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      setFinish(btn.dataset.finish, btn.dataset.label);
    });
  });

  // Room Ambient Toggle
  document.querySelectorAll('.room-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.room = btn.dataset.room;
      document.querySelectorAll('.room-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderLampState();
    });
  });

  // Preset Pills
  document.querySelectorAll('.preset-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.isOn = true;
      state.brightness = Number(pill.dataset.brightness);
      state.lastActiveBrightness = state.brightness;
      state.kelvin = Number(pill.dataset.kelvin);
      renderLampState();
    });
  });

  // Interactive Rotary Brass Knob (Pointer drag + keyboard)
  let draggingKnob = false;
  let dragStartY = 0;
  let dragStartBrightness = 78;

  rotaryKnob.addEventListener('pointerdown', (e) => {
    draggingKnob = true;
    dragStartY = e.clientY;
    dragStartBrightness = state.isOn ? state.brightness : 0;
    rotaryKnob.setPointerCapture(e.pointerId);
  });

  rotaryKnob.addEventListener('pointermove', (e) => {
    if (!draggingKnob) return;
    const deltaY = dragStartY - e.clientY;
    const sensitivity = 0.65;
    setBrightness(dragStartBrightness + deltaY * sensitivity);
  });

  function stopKnobDrag(e) {
    if (!draggingKnob) return;
    draggingKnob = false;
    if (rotaryKnob.hasPointerCapture(e.pointerId)) {
      rotaryKnob.releasePointerCapture(e.pointerId);
    }
  }

  rotaryKnob.addEventListener('pointerup', stopKnobDrag);
  rotaryKnob.addEventListener('pointercancel', stopKnobDrag);

  rotaryKnob.addEventListener('keydown', (e) => {
    const current = state.isOn ? state.brightness : 0;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      setBrightness(current + 5);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setBrightness(current - 5);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      toggleLampPower();
    }
  });

  // Product Anatomy Hotspots & Tabs
  function selectAnatomyPart(index) {
    document.querySelectorAll('.hotspot').forEach((pin) => {
      pin.classList.toggle('is-active', pin.dataset.part === index);
    });
    document.querySelectorAll('.anatomy-item').forEach((item) => {
      const active = item.dataset.part === index;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
  }

  document.querySelectorAll('.hotspot, .anatomy-item').forEach((el) => {
    el.addEventListener('click', () => {
      selectAnatomyPart(el.dataset.part);
    });
  });

  // Cord Option Chips
  document.querySelectorAll('#orderCordOptions .option-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#orderCordOptions .option-chip').forEach((c) => {
        c.classList.remove('is-active');
      });
      chip.classList.add('is-active');
      state.cord = chip.dataset.cord;
      state.cordExtra = state.cord === 'Signal Red' ? 10 : 0;
      syncFinishUI();
    });
  });

  // Shopping Bag Drawer Logic
  function openBag() {
    bagBackdrop.hidden = false;
    bagDrawer.hidden = false;
    checkoutConfirm.hidden = true;
    renderBag();
  }

  function closeBag() {
    bagBackdrop.hidden = true;
    bagDrawer.hidden = true;
  }

  function renderBag() {
    const totalCount = state.bag.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = state.bag.reduce((sum, item) => sum + item.price * item.qty, 0);

    bagCount.textContent = String(totalCount);
    bagSubtotal.textContent = `$${totalAmount}`;
    checkoutBtn.disabled = state.bag.length === 0;

    if (state.bag.length === 0) {
      bagItemsContainer.innerHTML = '<p class="bag-empty">Your bag is currently empty. Configure a lamp below to add it.</p>';
      return;
    }

    bagItemsContainer.innerHTML = state.bag.map((item, idx) => `
      <div class="bag-item">
        <div>
          <p class="bag-item-title">SUND L-01 Task Lamp</p>
          <p class="bag-item-meta">${item.finishLabel} · ${item.cord} Cord</p>
          <div class="qty-stepper">
            <button type="button" data-action="dec" data-index="${idx}" aria-label="Decrease quantity">−</button>
            <span>${item.qty}</span>
            <button type="button" data-action="inc" data-index="${idx}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="bag-item-right">
          <span class="bag-item-price">$${item.price * item.qty}</span>
          <button type="button" class="remove-link" data-action="remove" data-index="${idx}">Remove</button>
        </div>
      </div>
    `).join('');
  }

  bagItemsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    const action = btn.dataset.action;
    const item = state.bag[idx];
    if (!item) return;

    if (action === 'inc') {
      item.qty += 1;
    } else if (action === 'dec') {
      item.qty -= 1;
      if (item.qty <= 0) state.bag.splice(idx, 1);
    } else if (action === 'remove') {
      state.bag.splice(idx, 1);
    }
    renderBag();
  });

  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const unitPrice = BASE_PRICE + state.cordExtra;
    const existing = state.bag.find(
      (item) => item.finish === state.finish && item.cord === state.cord
    );

    if (existing) {
      existing.qty += 1;
    } else {
      state.bag.push({
        finish: state.finish,
        finishLabel: state.finishLabel,
        cord: state.cord,
        price: unitPrice,
        qty: 1
      });
    }
    openBag();
  });

  openBagBtn.addEventListener('click', openBag);
  closeBagBtn.addEventListener('click', closeBag);
  bagBackdrop.addEventListener('click', closeBag);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !bagDrawer.hidden) {
      closeBag();
    }
  });

  checkoutBtn.addEventListener('click', () => {
    if (state.bag.length === 0) return;
    const count = state.bag.reduce((sum, item) => sum + item.qty, 0);
    state.bag = [];
    renderBag();
    checkoutConfirm.hidden = false;
    checkoutConfirm.textContent = `Batch 04 reservation noted for ${count} ${count === 1 ? 'lamp' : 'lamps'}. No payment was charged in this preview.`;
  });

  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = newsletterEmail.value.trim();
    if (!email) return;
    newsletterMsg.textContent = `Added ${email} to Batch 05 release notes.`;
    newsletterEmail.value = '';
  });

  // Initialize
  renderLampState();
  renderBag();
})();

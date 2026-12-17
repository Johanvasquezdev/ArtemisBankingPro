import { gsap } from 'gsap';
import { createCardScene } from './artemis-card.js';

const stage = document.querySelector('[data-card-stage]');
const finishes = document.querySelector('[data-card-finishes]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (stage && 'IntersectionObserver' in window) {
    let scene, canvas, sizeObserver, running = false, visible = false, started = false;
    const pointer = { x: 0, y: 0 };
    let x = 0, y = 0;
    function tick(_time, elapsed) {
        const delta = Math.min(elapsed / 1000, .065);
        const damp = 1 - Math.exp(-5 * delta);
        x += (pointer.y - x) * damp;
        y += (pointer.x - y) * damp;
        scene.render({ x: -.11 + x * .13, y: -.22 + y * .23, z: -.13, delta });
    }
    function synchronize() {
        const active = Boolean(scene && visible && !document.hidden && !reduced.matches);
        if (active === running) return;
        running = active;
        if (active) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
    }
    async function initialize() {
        if (started || reduced.matches) return;
        started = true;
        await document.fonts.load('590 57px Outfit').catch(() => {});
        if (reduced.matches) { started = false; return; }
        try {
            canvas = document.createElement('canvas');
            canvas.setAttribute('aria-hidden', 'true');
            scene = createCardScene(canvas, stage.clientWidth, stage.clientHeight, devicePixelRatio);
            stage.append(canvas);
            scene.render();
            stage.classList.add('is-live');
            finishes.hidden = false;
            sizeObserver = new ResizeObserver(() => {
                scene.resize(stage.clientWidth, stage.clientHeight);
                scene.render();
            });
            sizeObserver.observe(stage);
            canvas.addEventListener('webglcontextlost', () => {
                stage.classList.remove('is-live');
                finishes.hidden = true;
                sizeObserver.disconnect();
                gsap.ticker.remove(tick);
                running = false;
                scene.dispose();
                scene = null;
                canvas.remove();
            }, { once: true });
            synchronize();
        } catch {
            // The product render is present even if WebGL cannot start.
        }
    }
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) initialize();
        synchronize();
    }).observe(stage);
    reduced.addEventListener('change', () => {
        finishes.hidden = reduced.matches || !scene;
        if (visible) initialize();
        synchronize();
    });
    document.addEventListener('visibilitychange', synchronize);
    stage.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const box = stage.getBoundingClientRect();
        pointer.x = (event.clientX - box.left) / box.width * 2 - 1;
        pointer.y = (event.clientY - box.top) / box.height * 2 - 1;
    });
    stage.addEventListener('pointerleave', () => { pointer.x = 0; pointer.y = 0; });
    finishes.addEventListener('click', event => {
        const option = event.target.closest('[data-finish]');
        if (!option || !scene) return;
        scene.finish(option.dataset.finish);
        for (const button of finishes.children) button.setAttribute('aria-pressed', String(button === option));
    });
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const finishes = {
    onyx: { base: 0x20201f, edge: 0xd3ad68, ink: '#f5e7c6', trace: '#e2b975' },
    gold: { base: 0xb39050, edge: 0xf4d694, ink: '#24190b', trace: '#533b1c' }
};

function roundedCard(width, height, radius) {
    const x = -width / 2;
    const y = -height / 2;
    const outline = new THREE.Shape();
    outline.moveTo(x + radius, y);
    outline.lineTo(x + width - radius, y);
    outline.quadraticCurveTo(x + width, y, x + width, y + radius);
    outline.lineTo(x + width, y + height - radius);
    outline.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    outline.lineTo(x + radius, y + height);
    outline.quadraticCurveTo(x, y + height, x, y + height - radius);
    outline.lineTo(x, y + radius);
    outline.quadraticCurveTo(x, y, x + radius, y);
    return outline;
}

function faceTexture(colors) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1, 1, 958, 598, 43);
    ctx.clip();
    ctx.translate(710, 339);
    ctx.rotate(-.32);
    ctx.strokeStyle = colors.trace;
    ctx.lineWidth = 1.12;
    for (let i = 0; i < 34; i++) {
        ctx.globalAlpha = .18 + i * .017;
        ctx.beginPath();
        ctx.ellipse(0, 0, 118 + i * 6.3, 48 + i * 5.2, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = colors.ink;
    ctx.font = '590 57px Outfit, sans-serif';
    ctx.fillText('artemis.', 67, 108);
    ctx.font = '530 18px Outfit, sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('BANKING PRO', 70, 142);
    ctx.fillText('TARJETA DIGITAL', 70, 540);
    ctx.textAlign = 'right';
    ctx.globalAlpha = .8;
    ctx.fillText('DEMO', 892, 540);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

function studioLight(scene, color, intensity, x, y, z) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
}

export function createCardScene(canvas, width, height, pixelRatio = 1) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(pixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = generator.fromScene(room, .12);
    room.dispose();
    generator.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = .85;
    studioLight(scene, 0xffe3ba, 2.0, -2, 4, 5);
    studioLight(scene, 0xf6f1e7, 1.0, 4, -.5, 3);
    studioLight(scene, 0xfff6d8, 1.1, 1, 2, -4);

    const camera = new THREE.PerspectiveCamera(35, width / height, .1, 50);
    const card = new THREE.Group();
    scene.add(card);

    const base = new THREE.MeshPhysicalMaterial({ color: finishes.onyx.base, metalness: .64, roughness: .43, clearcoat: .4 });
    const edge = new THREE.MeshStandardMaterial({ color: finishes.onyx.edge, metalness: .76, roughness: .25 });
    const shell = new THREE.ExtrudeGeometry(roundedCard(3.32, 2.08, .135), {
        depth: .045, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .021, bevelThickness: .016, curveSegments: 14
    });
    card.add(new THREE.Mesh(shell, [base, edge]));

    const artwork = Object.fromEntries(Object.entries(finishes).map(([key, colors]) => [key, faceTexture(colors)]));
    const print = new THREE.MeshBasicMaterial({ map: artwork.onyx, transparent: true, depthWrite: false, toneMapped: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.32, 2.08), print);
    face.position.z = .062;
    card.add(face);

    const chip = new THREE.MeshStandardMaterial({ color: 0xbf9d5d, metalness: .67, roughness: .28 });
    const chipGeometry = new THREE.ExtrudeGeometry(roundedCard(.47, .36, .065), { depth: .008, bevelEnabled: true, bevelSize: .007, bevelThickness: .004, bevelSegments: 2, curveSegments: 8 });
    const chipBody = new THREE.Mesh(chipGeometry, chip);
    chipBody.position.set(-1.147, .035, .062);
    card.add(chipBody);
    const chipLine = new THREE.LineBasicMaterial({ color: 0x765b3e, transparent: true, opacity: .9 });
    const etch = [-.093, 0, .093].flatMap(y => [[-.224,y],[-.069,y],[.069,y],[.224,y]])
        .concat([[-.07,-.174],[-.07,.174],[.07,-.174],[.07,.174]]);
    const lines = new THREE.BufferGeometry().setFromPoints(etch.map(([x,y]) => new THREE.Vector3(x,y,.014)));
    chipBody.add(new THREE.LineSegments(lines, chipLine));

    const nextBase = new THREE.Color(finishes.onyx.base);
    const nextEdge = new THREE.Color(finishes.onyx.edge);
    const resize = (w, h) => {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    };
    resize(width, height);

    return {
        resize,
        finish(name) {
            const choice = finishes[name];
            if (!choice) return;
            nextBase.setHex(choice.base);
            nextEdge.setHex(choice.edge);
            print.map = artwork[name];
        },
        render({ x = -.11, y = -.22, z = -.13, distance = 6.15, offset = 0, delta = 1 } = {}) {
            base.color.lerp(nextBase, 1 - Math.exp(-7 * delta));
            edge.color.lerp(nextEdge, 1 - Math.exp(-7 * delta));
            camera.position.set(0, 0, distance);
            card.rotation.set(x, y, z);
            card.position.x = offset;
            renderer.render(scene, camera);
        },
        dispose() {
            environment.dispose();
            scene.traverse(node => {
                node.geometry?.dispose();
                for (const material of [node.material].flat()) material?.dispose();
            });
            Object.values(artwork).forEach(texture => texture.dispose());
            renderer.dispose();
        }
    };
}

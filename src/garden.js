/**
 * Garden Module
 * Grows a tree in the corner of the app each time a session completes.
 * Trees persist across page reloads via localStorage.
 */

const STORAGE_KEY = 'pomodoro_garden';
const MAX_TREES = 30; // max visible trees before we wrap/compact

// Tree templates — SVG path data for variety
const TREE_TYPES = [
    {
        // Round deciduous tree
        name: 'deciduous',
        colors: ['#2ecc71', '#27ae60', '#1abc9c', '#16a085'],
        render(color, height) {
            const w = 32 + height * 8;
            const h = 48 + height * 12;
            return `
        <svg class="garden-tree" viewBox="0 0 40 60" width="${w}" height="${h}" style="--grow-delay: ${Math.random() * 0.3}s">
          <rect class="tree-trunk" x="17" y="38" width="6" height="18" rx="2" fill="#8B6914"/>
          <circle class="tree-canopy" cx="20" cy="22" r="16" fill="${color}"/>
          <circle class="tree-canopy" cx="15" cy="18" r="9" fill="${color}" opacity="0.6" filter="brightness(1.3)"/>
        </svg>`;
        },
    },
    {
        // Pine / conifer tree
        name: 'pine',
        colors: ['#006400', '#228B22', '#2d6a4f', '#40916c'],
        render(color, height) {
            const w = 28 + height * 6;
            const h = 50 + height * 12;
            return `
        <svg class="garden-tree" viewBox="0 0 40 60" width="${w}" height="${h}" style="--grow-delay: ${Math.random() * 0.3}s">
          <rect class="tree-trunk" x="18" y="44" width="5" height="12" rx="1.5" fill="#8B6914"/>
          <polygon class="tree-canopy" points="20,4 35,30 28,28 36,46 5,46 13,28 6,30" fill="${color}"/>
        </svg>`;
        },
    },
    {
        // Flowering tree
        name: 'flower',
        colors: ['#ff69b4', '#ff85c8', '#dda0dd', '#da70d6'],
        render(color, height) {
            const w = 30 + height * 6;
            const h = 44 + height * 10;
            return `
        <svg class="garden-tree" viewBox="0 0 40 60" width="${w}" height="${h}" style="--grow-delay: ${Math.random() * 0.3}s">
          <rect class="tree-trunk" x="17" y="36" width="6" height="18" rx="2" fill="#8B6914"/>
          <circle class="tree-canopy" cx="20" cy="22" r="14" fill="#27ae60"/>
          <circle cx="14" cy="17" r="3.5" fill="${color}" class="tree-flower"/>
          <circle cx="25" cy="15" r="3" fill="${color}" class="tree-flower"/>
          <circle cx="20" cy="12" r="3.5" fill="${color}" class="tree-flower"/>
          <circle cx="17" cy="25" r="2.5" fill="${color}" class="tree-flower"/>
          <circle cx="26" cy="23" r="3" fill="${color}" class="tree-flower"/>
        </svg>`;
        },
    },
    {
        // Small bush / shrub
        name: 'bush',
        colors: ['#2ecc71', '#27ae60', '#58d68d', '#82e0aa'],
        render(color, height) {
            const w = 28 + height * 4;
            const h = 22 + height * 4;
            return `
        <svg class="garden-tree" viewBox="0 0 40 40" width="${w}" height="${h}" style="--grow-delay: ${Math.random() * 0.3}s">
          <ellipse class="tree-canopy" cx="20" cy="22" rx="16" ry="12" fill="${color}"/>
          <ellipse class="tree-canopy" cx="16" cy="18" rx="9" ry="7" fill="${color}" opacity="0.5" filter="brightness(1.25)"/>
        </svg>`;
        },
    },
];

function loadGarden() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveGarden(trees) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trees));
}

export function createGardenManager() {
    let trees = loadGarden();
    let container = null;

    function init(containerEl) {
        container = containerEl;
        renderAll();
    }

    function plantTree(animate = true) {
        const typeIndex = Math.floor(Math.random() * TREE_TYPES.length);
        const type = TREE_TYPES[typeIndex];
        const colorIndex = Math.floor(Math.random() * type.colors.length);

        const tree = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            type: typeIndex,
            color: colorIndex,
            height: Math.random() * 2, // 0-2 size variation
            x: computeTreeX(trees.length),
            plantedAt: Date.now(),
        };

        trees.push(tree);

        // Keep garden from getting too huge in storage
        if (trees.length > MAX_TREES * 2) {
            trees = trees.slice(-MAX_TREES);
        }

        saveGarden(trees);

        if (container) {
            appendTreeEl(tree, animate);
        }

        return tree;
    }

    function computeTreeX(index) {
        // Spread trees across the bottom with random jitter
        const position = index % MAX_TREES;
        const baseX = 5 + (position / MAX_TREES) * 90;
        const jitter = (Math.random() - 0.5) * 8;
        return Math.max(3, Math.min(97, baseX + jitter));
    }

    function appendTreeEl(tree, animate = false) {
        if (!container) return;
        const type = TREE_TYPES[tree.type];
        const color = type.colors[tree.color];

        const wrapper = document.createElement('div');
        wrapper.className = `garden-tree-wrapper${animate ? ' garden-tree--growing' : ''}`;
        wrapper.style.left = `${tree.x}%`;
        wrapper.innerHTML = type.render(color, tree.height);
        container.appendChild(wrapper);
    }

    function renderAll() {
        if (!container) return;
        container.innerHTML = '';

        // Only render the last MAX_TREES
        const visible = trees.slice(-MAX_TREES);
        visible.forEach((tree) => appendTreeEl(tree, false));
    }

    function getTreeCount() {
        return trees.length;
    }

    function clear() {
        trees = [];
        saveGarden(trees);
        if (container) container.innerHTML = '';
    }

    return {
        init,
        plantTree,
        getTreeCount,
        renderAll,
        clear,
    };
}

export { STORAGE_KEY, TREE_TYPES, MAX_TREES };

/**
 * Garden Module Tests
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createGardenManager, STORAGE_KEY, TREE_TYPES, MAX_TREES } from '../src/garden.js';

describe('Garden Module', () => {
    let garden;

    beforeEach(() => {
        localStorage.removeItem(STORAGE_KEY);
        garden = createGardenManager();
    });

    describe('plantTree', () => {
        it('should increment tree count', () => {
            expect(garden.getTreeCount()).toBe(0);
            garden.plantTree(false);
            expect(garden.getTreeCount()).toBe(1);
            garden.plantTree(false);
            expect(garden.getTreeCount()).toBe(2);
        });

        it('should persist trees to localStorage', () => {
            garden.plantTree(false);
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            expect(stored).toHaveLength(1);
            expect(stored[0]).toHaveProperty('id');
            expect(stored[0]).toHaveProperty('type');
            expect(stored[0]).toHaveProperty('color');
            expect(stored[0]).toHaveProperty('height');
            expect(stored[0]).toHaveProperty('x');
            expect(stored[0]).toHaveProperty('plantedAt');
        });

        it('should assign valid tree type index', () => {
            for (let i = 0; i < 20; i++) {
                garden.plantTree(false);
            }
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            stored.forEach((tree) => {
                expect(tree.type).toBeGreaterThanOrEqual(0);
                expect(tree.type).toBeLessThan(TREE_TYPES.length);
            });
        });

        it('should assign valid color index', () => {
            for (let i = 0; i < 20; i++) {
                garden.plantTree(false);
            }
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            stored.forEach((tree) => {
                const type = TREE_TYPES[tree.type];
                expect(tree.color).toBeGreaterThanOrEqual(0);
                expect(tree.color).toBeLessThan(type.colors.length);
            });
        });

        it('should position trees between 3% and 97%', () => {
            for (let i = 0; i < 30; i++) {
                garden.plantTree(false);
            }
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            stored.forEach((tree) => {
                expect(tree.x).toBeGreaterThanOrEqual(3);
                expect(tree.x).toBeLessThanOrEqual(97);
            });
        });

        it('should cap storage at MAX_TREES when exceeding limit', () => {
            for (let i = 0; i < MAX_TREES * 2 + 5; i++) {
                garden.plantTree(false);
            }
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            expect(stored.length).toBeLessThanOrEqual(MAX_TREES + 5);
        });
    });

    describe('persistence', () => {
        it('should load existing trees from localStorage', () => {
            garden.plantTree(false);
            garden.plantTree(false);
            garden.plantTree(false);

            // Create a new manager — should load existing trees
            const garden2 = createGardenManager();
            expect(garden2.getTreeCount()).toBe(3);
        });

        it('should handle corrupted localStorage gracefully', () => {
            localStorage.setItem(STORAGE_KEY, 'not valid json');
            const garden2 = createGardenManager();
            expect(garden2.getTreeCount()).toBe(0);
        });
    });

    describe('clear', () => {
        it('should remove all trees', () => {
            garden.plantTree(false);
            garden.plantTree(false);
            expect(garden.getTreeCount()).toBe(2);
            garden.clear();
            expect(garden.getTreeCount()).toBe(0);
        });

        it('should clear localStorage', () => {
            garden.plantTree(false);
            garden.clear();
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            expect(stored).toEqual([]);
        });
    });

    describe('DOM rendering', () => {
        it('should render trees into container', () => {
            const container = document.createElement('div');
            garden.init(container);
            garden.plantTree(false);
            garden.plantTree(false);
            expect(container.children.length).toBe(2);
        });

        it('should add growth class when animate=true', () => {
            const container = document.createElement('div');
            garden.init(container);
            garden.plantTree(true);
            const wrapper = container.children[0];
            expect(wrapper.classList.contains('garden-tree--growing')).toBe(true);
        });

        it('should not add growth class when animate=false', () => {
            const container = document.createElement('div');
            garden.init(container);
            garden.plantTree(false);
            const wrapper = container.children[0];
            expect(wrapper.classList.contains('garden-tree--growing')).toBe(false);
        });

        it('should render all existing trees on init', () => {
            garden.plantTree(false);
            garden.plantTree(false);
            garden.plantTree(false);

            const container = document.createElement('div');
            const garden2 = createGardenManager();
            garden2.init(container);
            expect(container.children.length).toBe(3);
        });

        it('should set left position style on wrapper', () => {
            const container = document.createElement('div');
            garden.init(container);
            garden.plantTree(false);
            const wrapper = container.children[0];
            expect(wrapper.style.left).toMatch(/^[\d.]+%$/);
        });
    });

    describe('TREE_TYPES', () => {
        it('should have at least 3 tree types', () => {
            expect(TREE_TYPES.length).toBeGreaterThanOrEqual(3);
        });

        it('each type should have name, colors, and render function', () => {
            TREE_TYPES.forEach((type) => {
                expect(type.name).toBeDefined();
                expect(type.colors.length).toBeGreaterThan(0);
                expect(typeof type.render).toBe('function');
            });
        });

        it('render should return SVG string', () => {
            TREE_TYPES.forEach((type) => {
                const svg = type.render(type.colors[0], 1);
                expect(svg).toContain('<svg');
                expect(svg).toContain('</svg>');
            });
        });
    });
});

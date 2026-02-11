/**
 * Settings Module - アプリ設定管理
 */
const Settings = {
    defaults: {
        themeMode: 'dark',       // 'dark', 'light', 'schedule'
        scheduleType: 'manual',  // 'manual', 'sunrise'
        scheduleLight: '07:00',
        scheduleDark: '19:00',
        accentColor: '#6366f1',  // indigo
        // ダーク用カスタム色
        darkColors: {
            bgPrimary: '',
            bgCard: '',
            bubbleBg: '',
            textPrimary: ''
        },
        // ライト用カスタム色
        lightColors: {
            bgPrimary: '',
            bgCard: '',
            bubbleBg: '',
            textPrimary: ''
        }
    },

    get() {
        const saved = localStorage.getItem('quickmemo_settings');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                return {
                    ...this.defaults,
                    ...parsed,
                    darkColors: { ...this.defaults.darkColors, ...(parsed.darkColors || {}) },
                    lightColors: { ...this.defaults.lightColors, ...(parsed.lightColors || {}) }
                };
            } catch (e) {
                return { ...this.defaults };
            }
        }
        return { ...this.defaults };
    },

    save(settings) {
        localStorage.setItem('quickmemo_settings', JSON.stringify(settings));
    },

    generatePalette(hex) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return {
            accent: hex,
            accentLight: `rgba(${r}, ${g}, ${b}, 0.15)`,
            accentMid: `rgba(${r}, ${g}, ${b}, 0.3)`,
            bubbleGradient: `linear-gradient(135deg, ${hex} 0%, rgba(${Math.max(0, r - 30)}, ${Math.max(0, g - 30)}, ${b}, 1) 100%)`
        };
    },

    applyTheme() {
        const settings = this.get();
        const root = document.documentElement;

        const palette = this.generatePalette(settings.accentColor);
        root.style.setProperty('--accent', palette.accent);
        root.style.setProperty('--accent-hover', palette.accentLight);
        root.style.setProperty('--accent-glow', palette.accentMid);

        const isDark = this.shouldBeDark(settings);
        const colors = isDark ? settings.darkColors : settings.lightColors;

        // バブル背景
        if (colors.bubbleBg) {
            root.style.setProperty('--bubble-bg', colors.bubbleBg);
        } else {
            root.style.setProperty('--bubble-bg', palette.bubbleGradient);
        }

        if (isDark) {
            const bgP = colors.bgPrimary || '#0b0e14';
            root.style.setProperty('--bg-primary', bgP);
            root.style.setProperty('--bg-secondary', colors.bgPrimary ? this._lighten(bgP, 15) : '#151922');
            root.style.setProperty('--bg-card', colors.bgCard || '#1e2330');
            root.style.setProperty('--bg-input', colors.bgPrimary ? this._lighten(bgP, 30) : '#2a3042');
            root.style.setProperty('--text-primary', colors.textPrimary || '#f8fafc');
            root.style.setProperty('--text-secondary', '#94a3b8');
            root.style.setProperty('--bg-hover', colors.bgPrimary ? this._lighten(bgP, 40) : '#333b4d');
            root.style.setProperty('--text-muted', '#64748b');
            root.style.setProperty('--border', 'rgba(255, 255, 255, 0.08)');
        } else {
            const bgP = colors.bgPrimary || '#f8f9fa';
            root.style.setProperty('--bg-primary', bgP);
            root.style.setProperty('--bg-secondary', colors.bgPrimary ? this._darken(bgP, 3) : '#ffffff');
            root.style.setProperty('--bg-card', colors.bgCard || '#ffffff');
            root.style.setProperty('--bg-input', colors.bgPrimary ? this._darken(bgP, 5) : '#f1f3f5');
            root.style.setProperty('--text-primary', colors.textPrimary || '#1a1a2e');
            root.style.setProperty('--text-secondary', '#495057');
            root.style.setProperty('--bg-hover', colors.bgPrimary ? this._darken(bgP, 8) : '#e9ecef');
            root.style.setProperty('--text-muted', '#868e96');
            root.style.setProperty('--border', 'rgba(0, 0, 0, 0.1)');
        }
    },

    _lighten(hex, amount) {
        const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
        const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
        const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    },

    _darken(hex, amount) {
        const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount);
        const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount);
        const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    },

    shouldBeDark(settings) {
        switch (settings.themeMode) {
            case 'dark': return true;
            case 'light': return false;
            case 'schedule': {
                if (settings.scheduleType === 'sunrise') {
                    const month = new Date().getMonth();
                    const sunriseHours = [6.8, 6.5, 6.0, 5.3, 4.8, 4.5, 4.7, 5.1, 5.4, 5.7, 6.2, 6.7];
                    const sunsetHours = [16.8, 17.3, 17.8, 18.2, 18.6, 19.0, 19.0, 18.5, 17.8, 17.2, 16.7, 16.5];
                    const now = new Date();
                    const h = now.getHours() + now.getMinutes() / 60;
                    return h < sunriseHours[month] || h >= sunsetHours[month];
                }
                const now = new Date();
                const nowMin = now.getHours() * 60 + now.getMinutes();
                const [lh, lm] = settings.scheduleLight.split(':').map(Number);
                const [dh, dm] = settings.scheduleDark.split(':').map(Number);
                return nowMin < (lh * 60 + lm) || nowMin >= (dh * 60 + dm);
            }
            default: return true;
        }
    },

    openModal() {
        const settings = this.get();
        const isDark = this.shouldBeDark(settings);

        const presetColors = [
            { name: 'Indigo', color: '#6366f1' },
            { name: 'Blue', color: '#3b82f6' },
            { name: 'Cyan', color: '#06b6d4' },
            { name: 'Emerald', color: '#10b981' },
            { name: 'Amber', color: '#f59e0b' },
            { name: 'Rose', color: '#f43f5e' },
            { name: 'Purple', color: '#a855f7' },
            { name: 'Pink', color: '#ec4899' },
            { name: 'Orange', color: '#f97316' },
        ];

        // SVGアイコン（モノクロ）
        const icons = {
            dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
            light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>',
            schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>'
        };

        const darkColors = settings.darkColors || {};
        const lightColors = settings.lightColors || {};

        const modalHtml = `
        <div class="modal-overlay" id="appSettingsModal">
            <div class="modal app-settings-modal">
                <div class="modal-header">
                    <h3>アプリ設定</h3>
                    <button class="icon-btn-small" id="closeAppSettings">✕</button>
                </div>
                <div class="modal-body app-settings-body">
                    <div class="settings-section">
                        <h4 class="settings-label">テーマモード</h4>
                        <div class="settings-options">
                            <label class="settings-radio ${settings.themeMode === 'dark' ? 'active' : ''}">
                                <input type="radio" name="themeMode" value="dark" ${settings.themeMode === 'dark' ? 'checked' : ''}>
                                <span class="radio-icon">${icons.dark}</span>
                                <span>ダーク</span>
                            </label>
                            <label class="settings-radio ${settings.themeMode === 'light' ? 'active' : ''}">
                                <input type="radio" name="themeMode" value="light" ${settings.themeMode === 'light' ? 'checked' : ''}>
                                <span class="radio-icon">${icons.light}</span>
                                <span>ライト</span>
                            </label>
                            <label class="settings-radio ${settings.themeMode === 'schedule' ? 'active' : ''}">
                                <input type="radio" name="themeMode" value="schedule" ${settings.themeMode === 'schedule' ? 'checked' : ''}>
                                <span class="radio-icon">${icons.schedule}</span>
                                <span>時間指定</span>
                            </label>
                        </div>
                        <div class="schedule-options ${settings.themeMode === 'schedule' ? '' : 'hidden'}" id="scheduleOptions">
                            <div class="schedule-type-row">
                                <label class="schedule-type-radio ${settings.scheduleType !== 'sunrise' ? 'active' : ''}">
                                    <input type="radio" name="scheduleType" value="manual" ${settings.scheduleType !== 'sunrise' ? 'checked' : ''}>
                                    <span>手動設定</span>
                                </label>
                                <label class="schedule-type-radio ${settings.scheduleType === 'sunrise' ? 'active' : ''}">
                                    <input type="radio" name="scheduleType" value="sunrise" ${settings.scheduleType === 'sunrise' ? 'checked' : ''}>
                                    <span>日の出/日の入り</span>
                                </label>
                            </div>
                            <div class="schedule-times ${settings.scheduleType === 'sunrise' ? 'hidden' : ''}" id="scheduleTimes">
                                <div class="time-row">
                                    <span>ライト開始</span>
                                    <input type="time" id="scheduleLight" value="${settings.scheduleLight}">
                                </div>
                                <div class="time-row">
                                    <span>ダーク開始</span>
                                    <input type="time" id="scheduleDark" value="${settings.scheduleDark}">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="settings-section">
                        <h4 class="settings-label">基調カラー</h4>
                        <div class="color-presets">
                            ${presetColors.map(p => `
                                <button class="color-preset ${settings.accentColor === p.color ? 'active' : ''}"
                                    style="background: ${p.color}"
                                    data-color="${p.color}">
                                    ${settings.accentColor === p.color ? '✓' : ''}
                                </button>
                            `).join('')}
                            <label class="color-preset custom-color">
                                <input type="color" id="customAccent" value="${settings.accentColor}">
                                🎨
                            </label>
                        </div>
                    </div>

                    <div class="settings-section">
                        <h4 class="settings-label">個別色カスタマイズ</h4>
                        <div class="dual-color-tabs">
                            <button class="color-tab active" data-tab="dark">ダークモード用</button>
                            <button class="color-tab" data-tab="light">ライトモード用</button>
                        </div>
                        <div class="color-tab-content" id="darkColorTab">
                            <div class="custom-colors-grid">
                                <div class="color-item">
                                    <label>背景色</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="dark" data-key="bgPrimary" value="${darkColors.bgPrimary || '#0b0e14'}">
                                        <button class="color-reset" data-mode="dark" data-key="bgPrimary">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>カード背景</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="dark" data-key="bgCard" value="${darkColors.bgCard || '#1e2330'}">
                                        <button class="color-reset" data-mode="dark" data-key="bgCard">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>吹き出し</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="dark" data-key="bubbleBg" value="${darkColors.bubbleBg || settings.accentColor}">
                                        <button class="color-reset" data-mode="dark" data-key="bubbleBg">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>文字色</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="dark" data-key="textPrimary" value="${darkColors.textPrimary || '#f8fafc'}">
                                        <button class="color-reset" data-mode="dark" data-key="textPrimary">↺</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="color-tab-content hidden" id="lightColorTab">
                            <div class="custom-colors-grid">
                                <div class="color-item">
                                    <label>背景色</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="light" data-key="bgPrimary" value="${lightColors.bgPrimary || '#f8f9fa'}">
                                        <button class="color-reset" data-mode="light" data-key="bgPrimary">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>カード背景</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="light" data-key="bgCard" value="${lightColors.bgCard || '#ffffff'}">
                                        <button class="color-reset" data-mode="light" data-key="bgCard">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>吹き出し</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="light" data-key="bubbleBg" value="${lightColors.bubbleBg || settings.accentColor}">
                                        <button class="color-reset" data-mode="light" data-key="bubbleBg">↺</button>
                                    </div>
                                </div>
                                <div class="color-item">
                                    <label>文字色</label>
                                    <div class="color-input-row">
                                        <input type="color" class="custom-color-input" data-mode="light" data-key="textPrimary" value="${lightColors.textPrimary || '#1a1a2e'}">
                                        <button class="color-reset" data-mode="light" data-key="textPrimary">↺</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="settings-section">
                        <h4 class="settings-label">データ管理</h4>
                        <div class="cache-info">
                            <span class="cache-size" id="cacheSize">使用量: 計算中...</span>
                        </div>
                        <div class="cache-actions">
                            <button class="cache-clear-btn" id="clearSettingsBtn">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                                設定をリセット
                            </button>
                            <button class="cache-clear-btn danger" id="clearAllDataBtn">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                </svg>
                                すべてのデータを削除
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.bindModalEvents();
    },

    bindModalEvents() {
        const modal = document.getElementById('appSettingsModal');
        if (!modal) return;

        document.getElementById('closeAppSettings').addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target.id === 'appSettingsModal') this.closeModal();
        });

        // テーマモード
        modal.querySelectorAll('input[name="themeMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const settings = this.get();
                settings.themeMode = e.target.value;
                this.save(settings);
                modal.querySelectorAll('.settings-radio').forEach(r => r.classList.remove('active'));
                e.target.closest('.settings-radio').classList.add('active');
                const opts = document.getElementById('scheduleOptions');
                if (settings.themeMode === 'schedule') {
                    opts.classList.remove('hidden');
                } else {
                    opts.classList.add('hidden');
                }
                this.applyTheme();
            });
        });

        // スケジュールタイプ
        modal.querySelectorAll('input[name="scheduleType"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const settings = this.get();
                settings.scheduleType = e.target.value;
                this.save(settings);
                modal.querySelectorAll('.schedule-type-radio').forEach(r => r.classList.remove('active'));
                e.target.closest('.schedule-type-radio').classList.add('active');
                const times = document.getElementById('scheduleTimes');
                if (settings.scheduleType === 'sunrise') {
                    times.classList.add('hidden');
                } else {
                    times.classList.remove('hidden');
                }
                this.applyTheme();
            });
        });

        // スケジュール時間
        ['scheduleLight', 'scheduleDark'].forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('change', (e) => {
                    const settings = this.get();
                    settings[id] = e.target.value;
                    this.save(settings);
                    this.applyTheme();
                });
            }
        });

        // プリセット色
        modal.querySelectorAll('.color-preset[data-color]').forEach(btn => {
            btn.addEventListener('click', () => {
                const settings = this.get();
                settings.accentColor = btn.dataset.color;
                this.save(settings);
                this.applyTheme();
                modal.querySelectorAll('.color-preset').forEach(p => {
                    p.classList.remove('active');
                    if (p.dataset.color) p.textContent = '';
                });
                btn.classList.add('active');
                btn.textContent = '✓';
                this._syncColorInputs(modal, settings);
                if (typeof App !== 'undefined') App.renderMemos();
            });
        });

        // カスタムアクセント色
        const customAccent = document.getElementById('customAccent');
        if (customAccent) {
            customAccent.addEventListener('input', (e) => {
                const settings = this.get();
                settings.accentColor = e.target.value;
                this.save(settings);
                this.applyTheme();
                modal.querySelectorAll('.color-preset[data-color]').forEach(p => {
                    p.classList.remove('active');
                    p.textContent = '';
                });
                this._syncColorInputs(modal, settings);
                if (typeof App !== 'undefined') App.renderMemos();
            });
        }

        // タブ切替
        modal.querySelectorAll('.color-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                modal.querySelectorAll('.color-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                const tabName = tab.dataset.tab;
                document.getElementById('darkColorTab').classList.toggle('hidden', tabName !== 'dark');
                document.getElementById('lightColorTab').classList.toggle('hidden', tabName !== 'light');
            });
        });

        // 個別色変更
        modal.querySelectorAll('.custom-color-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const mode = e.target.dataset.mode;
                const key = e.target.dataset.key;
                const settings = this.get();
                const colorKey = mode === 'dark' ? 'darkColors' : 'lightColors';
                if (!settings[colorKey]) settings[colorKey] = {};
                settings[colorKey][key] = e.target.value;
                this.save(settings);
                this.applyTheme();
                if (typeof App !== 'undefined') App.renderMemos();
            });
        });

        // 個別色リセット
        modal.querySelectorAll('.color-reset').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                const key = btn.dataset.key;
                const settings = this.get();
                const colorKey = mode === 'dark' ? 'darkColors' : 'lightColors';
                if (settings[colorKey]) {
                    settings[colorKey][key] = '';
                    this.save(settings);
                    this.applyTheme();
                    if (typeof App !== 'undefined') App.renderMemos();
                }
                const input = btn.parentElement.querySelector('.custom-color-input');
                if (input) {
                    const defaults = mode === 'dark'
                        ? { bgPrimary: '#0b0e14', bgCard: '#1e2330', bubbleBg: settings.accentColor, textPrimary: '#f8fafc' }
                        : { bgPrimary: '#f8f9fa', bgCard: '#ffffff', bubbleBg: settings.accentColor, textPrimary: '#1a1a2e' };
                    input.value = defaults[key] || '';
                }
            });
        });

        // キャッシュサイズ表示
        const cacheSizeEl = document.getElementById('cacheSize');
        if (cacheSizeEl) {
            let totalBytes = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                totalBytes += (key.length + localStorage.getItem(key).length) * 2;
            }
            const kb = (totalBytes / 1024).toFixed(1);
            cacheSizeEl.textContent = `使用量: ${kb} KB`;
        }

        // 設定リセット
        document.getElementById('clearSettingsBtn').addEventListener('click', () => {
            this._showConfirm({
                title: '設定をリセット',
                message: '設定をデフォルトに戻しますか？\nメモデータは保持されます。',
                confirmText: 'リセット',
                danger: false,
                onConfirm: () => {
                    localStorage.removeItem('quickmemo_settings');
                    this.applyTheme();
                    this.closeModal();
                    this.openModal();
                    if (typeof App !== 'undefined') App.renderMemos();
                }
            });
        });

        // すべてのデータ削除
        document.getElementById('clearAllDataBtn').addEventListener('click', () => {
            this._showConfirm({
                title: 'すべてのデータを削除',
                message: 'メモ・設定・タグを含むすべてのデータが\n完全に削除されます。この操作は取り消せません。',
                confirmText: '削除する',
                danger: true,
                onConfirm: () => {
                    localStorage.clear();
                    this.applyTheme();
                    this.closeModal();
                    location.reload();
                }
            });
        });
    },

    /**
     * 基調カラー変更時にモーダル内のカラー入力を同期
     */
    _syncColorInputs(modal, settings) {
        modal.querySelectorAll('.custom-color-input').forEach(input => {
            const mode = input.dataset.mode;
            const key = input.dataset.key;
            const colors = mode === 'dark' ? settings.darkColors : settings.lightColors;
            if (!colors || !colors[key]) {
                const defaults = mode === 'dark'
                    ? { bgPrimary: '#0b0e14', bgCard: '#1e2330', bubbleBg: settings.accentColor, textPrimary: '#f8fafc' }
                    : { bgPrimary: '#f8f9fa', bgCard: '#ffffff', bubbleBg: settings.accentColor, textPrimary: '#1a1a2e' };
                input.value = defaults[key] || settings.accentColor;
            }
        });
    },

    /**
     * カスタム確認ダイアログ
     */
    _showConfirm({ title, message, confirmText = '確認', danger = false, onConfirm }) {
        const existing = document.getElementById('winderConfirmDialog');
        if (existing) existing.remove();

        const iconSvg = danger
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';

        const msgLines = message.split('\n').map(l => `<p>${l}</p>`).join('');

        const html = `
        <div class="confirm-overlay" id="winderConfirmDialog">
            <div class="confirm-dialog ${danger ? 'danger' : ''}">
                <div class="confirm-icon ${danger ? 'danger' : ''}">${iconSvg}</div>
                <h3 class="confirm-title">${title}</h3>
                <div class="confirm-message">${msgLines}</div>
                <div class="confirm-actions">
                    <button class="confirm-action-btn cancel" id="confirmCancel">キャンセル</button>
                    <button class="confirm-action-btn ok ${danger ? 'danger' : ''}" id="confirmOk">${confirmText}</button>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);

        const dialog = document.getElementById('winderConfirmDialog');
        document.getElementById('confirmCancel').addEventListener('click', () => dialog.remove());
        document.getElementById('confirmOk').addEventListener('click', () => {
            dialog.remove();
            onConfirm();
        });
        dialog.addEventListener('click', (e) => {
            if (e.target.id === 'winderConfirmDialog') dialog.remove();
        });
    },

    closeModal() {
        const modal = document.getElementById('appSettingsModal');
        if (modal) modal.remove();
    }
};


/**
 * App Module - メインアプリケーション
 */
const App = {
    // 現在の状態
    state: {
        selectedTags: [],
        currentFilter: 'all',
        searchQuery: '',
        editingMemoId: null,
        expandedTags: new Set()
    },

    // DOM要素
    elements: {},

    /**
     * アプリケーション初期化
     */
    init() {
        // アプリ初期化
        Settings.applyTheme();
        this.cacheElements();
        this.bindEvents();

        // コンテキストメニュー用バインド
        this.hideContextMenuBound = this.hideContextMenu.bind(this);

        // 初期表示
        this.renderMemos();
        this.renderTagSelector();
        this.renderFilterTags(); // 初期表示でもフィルタタグを描画

        // 初回起動時は一番下までスクロール
        this.elements.memoList.scrollTop = this.elements.memoList.scrollHeight;
    },

    /**
     * DOM要素をキャッシュ
     */
    /**
     * DOM要素をキャッシュ
     */
    cacheElements() {
        this.elements = {
            memoList: document.getElementById('memoList'),
            memoInput: document.getElementById('memoInput'),
            sendBtn: document.getElementById('sendBtn'),
            tagSelector: document.getElementById('tagSelector'),
            settingsBtn: document.getElementById('settingsBtn'), // Added
            searchBtn: document.getElementById('searchBtn'),
            filterBtn: document.getElementById('filterBtn'),
            searchPanel: document.getElementById('searchPanel'),
            filterPanel: document.getElementById('filterPanel'),
            searchInput: document.getElementById('searchInput'),
            filterTags: document.getElementById('filterTags'),

            emptyState: document.getElementById('emptyState'),
            tagSearchInput: document.getElementById('tagSearchInput'),
            tagSearchToggleBtn: document.getElementById('tagSearchToggleBtn'),
            calendarBtn: document.getElementById('calendarBtn'),
            appSettingsBtn: document.getElementById('appSettingsBtn')
        };
    },

    /**
     * イベントバインディング
     */
    bindEvents() {
        // 送信ボタン
        this.elements.sendBtn.addEventListener('click', () => this.handleSend());

        // 入力監視
        this.elements.memoInput.addEventListener('input', () => {
            this.handleInputChange();
            this.autoResizeTextarea();
        });

        // Enterキーで送信（Shift+Enterは改行）
        this.elements.memoInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSend();
            }
        });

        // 検索パネル開閉
        this.elements.searchBtn.addEventListener('click', () => this.toggleSearchPanel());

        // フィルタパネル開閉
        this.elements.filterBtn.addEventListener('click', () => this.toggleFilterPanel());

        // カレンダーパネル開閉
        if (this.elements.calendarBtn) {
            this.elements.calendarBtn.addEventListener('click', () => this.toggleCalendarPanel());
        }
        // アプリ設定
        if (this.elements.appSettingsBtn) {
            this.elements.appSettingsBtn.addEventListener('click', () => Settings.openModal());
        }

        // 検索入力
        this.elements.searchInput.addEventListener('input', (e) => {
            this.state.searchQuery = e.target.value;
            this.renderMemos();
        });

        // タグ設定ボタン
        if (this.elements.settingsBtn) {
            this.elements.settingsBtn.addEventListener('click', () => this.openTagManager());
        }

        // タグ検索
        this.elements.tagSearchInput.addEventListener('input', (e) => {
            this.renderTagSelector(e.target.value);
        });


        // タグ検索トグル
        if (this.elements.tagSearchToggleBtn) {
            this.elements.tagSearchToggleBtn.addEventListener('click', () => {
                const input = this.elements.tagSearchInput;
                if (input) {
                    input.classList.toggle('expanded');
                    if (input.classList.contains('expanded')) {
                        input.focus();
                    } else {
                        input.value = '';
                        this.renderTagSelector(); // Reset filter
                    }
                }
            });
        }


        // Winderタイトルクリックでリセット
        const title = document.querySelector('.header-title');
        if (title) {
            title.style.cursor = 'pointer';
            title.addEventListener('click', () => this.resetView());
        }

        // 画面のどこかをクリックしたらコンテキストメニューを閉じる + パネルを閉じる
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.context-menu') && !e.target.closest('.memo-bubble')) {
                this.hideContextMenu();
            }
            // パネル外クリックでパネルを閉じる（選択状態は保持）
            if (!e.target.closest('.search-panel') && !e.target.closest('.header-actions')) {
                this.elements.searchPanel.classList.add('hidden');
            }
            if (!e.target.closest('.filter-panel') && !e.target.closest('.header-actions')) {
                this.elements.filterPanel.classList.add('hidden');
            }
            if (!e.target.closest('.calendar-panel') && !e.target.closest('.header-actions')) {
                const calPanel = document.getElementById('calendarPanel');
                if (calPanel) calPanel.remove();
            }
        });
    },



    /**
     * タグ管理モーダルを開く
     */
    openTagManager() {
        const modalHtml = `
            <div class="modal-overlay" id="tagManagerModal">
                <div class="modal">
                    <div class="modal-header">
                        <h3>タグ設定</h3>
                        <button class="icon-btn-small" id="closeTagManagerBtn">✕</button>
                    </div>
                    <div class="modal-body">
                        <div id="tagListContainer" class="tag-list-container"></div>
                        <div class="add-tag-form">
                            <div class="form-row" style="margin-bottom: 8px;">
                                <label style="font-size: 0.8rem; color: var(--text-secondary); display: block; margin-bottom: 4px;">親タグを選択:</label>
                                <input type="hidden" id="newTagParent" value="">
                                <div id="parentTagTree" class="tree-selector"></div>
                            </div>
                            <div class="form-row">
                                <input type="text" id="newTagName" placeholder="新しいタグ名" class="tag-name-input" style="flex: 1;">
                                <button id="addNewTagBtn" class="add-tag-btn">追加</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.renderTagListInModal();
        this.renderParentTagTree();
        this.handleParentTagSelect('');

        // イベントバインディング
        document.getElementById('closeTagManagerBtn').addEventListener('click', () => this.closeTagManager());
        document.getElementById('tagManagerModal').addEventListener('click', (e) => {
            if (e.target.id === 'tagManagerModal') this.closeTagManager();
        });
        document.getElementById('addNewTagBtn').addEventListener('click', () => this.handleAddTag());
    },

    /**
     * 親タグ選択ツリーを描画
     */
    renderParentTagTree() {
        const container = document.getElementById('parentTagTree');
        if (!container) return;

        const tags = Tags.getTags();
        const buildTree = (allTags) => {
            const tree = [];
            const map = {};
            allTags.forEach(tag => { map[tag.id] = { ...tag, children: [] }; });
            allTags.forEach(tag => {
                if (tag.parentId && map[tag.parentId]) {
                    map[tag.parentId].children.push(map[tag.id]);
                } else {
                    tree.push(map[tag.id]);
                }
            });
            return tree;
        };

        const renderTreeOptions = (nodes, level = 0) => {
            let html = '';
            nodes.forEach(node => {
                const indent = level * 16;
                const hasChildren = node.children.length > 0;
                const isExpanded = this.state.expandedTags.has(node.id);
                const toggleBtn = hasChildren
                    ? `<span class="tree-toggle ${isExpanded ? 'expanded' : ''}" onclick="event.stopPropagation(); App.toggleTagExpansion('${node.id}', true)">▶</span>`
                    : `<span class="tree-toggle placeholder"></span>`;

                const parentInput = document.getElementById('newTagParent');
                const isSelected = parentInput && parentInput.value === node.id;
                const selectedClass = isSelected ? ' selected' : '';

                html += `
                    <div class="tree-node${selectedClass}" data-tag-id="${node.id}" onclick="App.handleParentTagSelect('${node.id}')">
                        <div class="tree-node-content" style="padding-left: ${indent}px;">
                            ${toggleBtn}
                            <span class="filter-color-dot" style="background: ${node.color}; width: 8px; height: 8px;"></span>
                            <span>${node.name}</span>
                        </div>
                    </div>
                `;

                if (hasChildren && isExpanded) {
                    html += renderTreeOptions(node.children, level + 1);
                }
            });
            return html;
        };

        const parentInput = document.getElementById('newTagParent');
        const rootSelected = !parentInput || !parentInput.value;
        const html = `
            <div class="tree-node${rootSelected ? ' selected' : ''}" data-tag-id="" onclick="App.handleParentTagSelect('')">
                <div class="tree-node-content">
                    <span style="color: var(--text-muted); font-size: 0.8em;">(ルート) 親タグなし</span>
                </div>
            </div>
            ${renderTreeOptions(buildTree(tags))}
        `;

        container.innerHTML = html;
    },



    /**
     * 親タグ選択時の処理
     */
    handleParentTagSelect(tagId) {
        document.getElementById('newTagParent').value = tagId;

        // Visual feedback
        document.querySelectorAll('.tree-selector .tree-node').forEach(el => {
            el.classList.remove('selected');
            if (el.dataset.tagId === tagId) {
                el.classList.add('selected');
            }
        });
    },

    /**
     * モーダル内のタグ一覧を描画 (階層表示)
     */
    renderTagListInModal() {
        const tags = Tags.getTags();
        const container = document.getElementById('tagListContainer');

        // ツリー構築
        const buildTree = (allTags) => {
            const tree = [];
            const map = {};
            allTags.forEach(tag => { map[tag.id] = { ...tag, children: [] }; });
            allTags.forEach(tag => {
                if (tag.parentId && map[tag.parentId]) {
                    map[tag.parentId].children.push(map[tag.id]);
                } else {
                    tree.push(map[tag.id]);
                }
            });
            return tree;
        };

        const renderTree = (nodes, level = 0) => {
            let html = '';
            nodes.forEach(node => {
                const indent = level * 20;
                const hasChildren = node.children.length > 0;
                const isExpanded = this.state.expandedTags.has('list_' + node.id);
                const toggleBtn = hasChildren
                    ? `<span class="tree-toggle ${isExpanded ? 'expanded' : ''}" onclick="event.stopPropagation(); App.toggleTagListExpansion('${node.id}')" style="margin-right: 4px;">▶</span>`
                    : `<span class="tree-toggle placeholder" style="margin-right: 4px;"></span>`;

                html += `
                    <div class="tag-list-item" data-tag-id="${node.id}" style="padding-left: ${8 + indent}px;">
                        ${toggleBtn}
                        <input type="color" class="tag-color-input" value="${node.color}" onchange="App.handleUpdateTag('${node.id}', 'color', this.value)">
                        <input type="text" class="tag-name-input" value="${node.name}" onchange="App.handleUpdateTag('${node.id}', 'name', this.value)">
                        <button class="tag-delete-btn" onclick="App.handleDeleteTag('${node.id}')">✕</button>
                    </div>
                `;
                if (hasChildren && isExpanded) {
                    html += renderTree(node.children, level + 1);
                }
            });
            return html;
        };

        container.innerHTML = renderTree(buildTree(tags));

        // Update parent select options as well (dynamic update)
        const parentSelect = document.getElementById('newTagParent');
        if (parentSelect) {
            const currentVal = parentSelect.value;
            // Re-generate options simple flat sorted list is fine for select
            const options = tags.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
            parentSelect.innerHTML = `<option value="">親タグなし (ルート)</option>${options}`;
            parentSelect.value = currentVal;
        }
    },

    /**
     * タグ追加ハンドラ
     */
    handleAddTag() {
        const nameInput = document.getElementById('newTagName');
        const parentInput = document.getElementById('newTagParent');

        const name = nameInput.value.trim();
        let color;
        const parentId = parentInput.value || null;

        // Inherit parent color if a parent is selected
        if (parentId) {
            const parentTag = Tags.getTags().find(t => t.id === parentId);
            if (parentTag) {
                color = parentTag.color;
            } else {
                color = this.getNextAvailableColor();
            }
        } else {
            // Auto-select unused color for root tags
            color = this.getNextAvailableColor();
        }

        if (name) {
            const newTag = Tags.addTag(name, color, parentId);
            this.closeTagManager();
            this.refreshApp();
            // Auto-select the new tag
            this.state.selectedTags = [newTag.id];
            this.renderTagSelector();
        }
    },

    /**
     * 未使用の色を自動選択
     */
    getNextAvailableColor() {
        const palette = [
            '#818cf8', '#f472b6', '#2dd4bf', '#fbbf24', '#a78bfa',
            '#4ade80', '#fb7185', '#38bdf8', '#facc15', '#c084fc',
            '#34d399', '#f87171', '#22d3ee', '#a3e635', '#e879f9'
        ];
        const usedColors = Tags.getTags()
            .filter(t => !t.parentId)
            .map(t => t.color.toLowerCase());

        for (const color of palette) {
            if (!usedColors.includes(color.toLowerCase())) {
                return color;
            }
        }
        // All colors used, return random from palette
        return palette[Math.floor(Math.random() * palette.length)];
    },

    /**
     * タグ更新ハンドラ
     */
    handleUpdateTag(id, field, value) {
        const tags = Tags.getTags();
        const tag = tags.find(t => t.id === id);
        if (tag) {
            if (field === 'name') tag.name = value;
            if (field === 'color') tag.color = value;
            // Preserve parentId when updating
            Tags.updateTag(id, tag.name, tag.color, tag.parentId);
            this.refreshApp();
        }
    },

    /**
     * タグ削除ハンドラ
     */
    handleDeleteTag(id) {
        this.showConfirmModal('このタグを削除しますか？', () => {
            Tags.deleteTag(id);
            this.renderTagListInModal();
            this.refreshApp();

            // 親タグ選択リストも更新 (インプレース更新)
            this.renderParentTagTree();
        });
    },

    /**
     * タグ変更後のアプリ更新
     */
    refreshApp() {
        this.renderTagSelector();
        this.renderFilterTags();
        this.renderMemos();
    },

    /**
     * アプリの状態をリセット (ホームに戻る)
     */
    resetView() {
        this.state.searchQuery = '';
        this.state.currentFilter = 'all';
        this.state.calendarFilter = null;
        this.state.activeTagPath = [];
        this.elements.searchInput.value = '';
        if (this.elements.tagSearchInput) this.elements.tagSearchInput.value = '';

        // パネルを閉じる
        if (!this.elements.searchPanel.classList.contains('hidden')) {
            this.toggleSearchPanel(false);
        }
        if (!this.elements.filterPanel.classList.contains('hidden')) {
            this.toggleFilterPanel(false);
        }
        const calendarPanel = document.getElementById('calendarPanel');
        if (calendarPanel) calendarPanel.remove();

        // コンテキストメニューも閉じる
        this.hideContextMenu();

        this.renderMemos();
        this.renderTagSelector();
        this.renderFilterTags();

        // スクロールを一番下に
        this.elements.memoList.scrollTop = this.elements.memoList.scrollHeight;
    },

    /**
     * タグの展開状態をトグル
     * @param {string} tagId 
     * @param {boolean} isModal モーダル内かどうか
     */
    toggleTagExpansion(tagId, isModal = false) {
        if (this.state.expandedTags.has(tagId)) {
            this.state.expandedTags.delete(tagId);
        } else {
            this.state.expandedTags.add(tagId);
        }

        if (isModal) {
            this.renderParentTagTree();
        } else {
            this.renderTagSelector();
            this.renderFilterTags();
        }
    },

    /**
     * タグリスト(設定画面)の展開/折りたたみ切り替え
     */
    toggleTagListExpansion(tagId) {
        const key = 'list_' + tagId;
        if (this.state.expandedTags.has(key)) {
            this.state.expandedTags.delete(key);
        } else {
            this.state.expandedTags.add(key);
        }
        this.renderTagListInModal();
    },

    // モーダル内のツリーを再描画(フリッカーなし)
    App_ForceUpdateSettingsTree() {
        const modal = document.getElementById('tagManagerModal');
        if (!modal) return;

        // 現在の入力状態を保存
        const currentSelection = document.getElementById('newTagParent')?.value || '';
        const currentColor = document.getElementById('newTagColor')?.value || '#818cf8';
        const currentName = document.getElementById('newTagName')?.value || '';

        // ツリー部分だけ再描画
        const treeContainer = document.getElementById('parentTagTree');
        if (treeContainer) {
            treeContainer.innerHTML = this.buildSettingsTreeHtml();
        }

        // タグリストも再描画
        this.renderTagListInModal();

        // 状態復元
        this.handleParentTagSelect(currentSelection);
        const colorEl = document.getElementById('newTagColor');
        const nameEl = document.getElementById('newTagName');
        if (colorEl) colorEl.value = currentColor;
        if (nameEl) nameEl.value = currentName;
    },

    // 設定モーダル用ツリーHTMLを生成
    buildSettingsTreeHtml() {
        const tags = Tags.getTags();

        const buildTree = (allTags) => {
            const tree = [];
            const map = {};
            allTags.forEach(tag => { map[tag.id] = { ...tag, children: [] }; });
            allTags.forEach(tag => {
                if (tag.parentId && map[tag.parentId]) {
                    map[tag.parentId].children.push(map[tag.id]);
                } else {
                    tree.push(map[tag.id]);
                }
            });
            return tree;
        };

        const renderTreeOptions = (nodes, level = 0) => {
            let html = '';
            nodes.forEach(node => {
                const indent = level * 16;
                const hasChildren = node.children.length > 0;
                const isExpanded = this.state.expandedTags.has(node.id);
                const toggleBtn = hasChildren
                    ? `<span class="tree-toggle ${isExpanded ? 'expanded' : ''}" onclick="event.stopPropagation(); App.toggleTagExpansion('${node.id}', true)">▶</span>`
                    : `<span class="tree-toggle placeholder"></span>`;

                html += `
                    <div class="tree-node" data-tag-id="${node.id}" onclick="App.handleParentTagSelect('${node.id}')">
                        <div class="tree-node-content" style="padding-left: ${indent}px;">
                            ${toggleBtn}
                            <span class="filter-color-dot" style="background: ${node.color}; width: 8px; height: 8px;"></span>
                            <span>${node.name}</span>
                        </div>
                    </div>
                `;

                if (hasChildren && isExpanded) {
                    html += renderTreeOptions(node.children, level + 1);
                }
            });
            return html;
        };

        return `
            <div class="tree-node" data-tag-id="" onclick="App.handleParentTagSelect('')">
                <div class="tree-node-content">
                    <span style="color: var(--text-muted); font-size: 0.8em;">(ルート) 親タグなし</span>
                </div>
            </div>
            ${renderTreeOptions(buildTree(tags))}
        `;
    },

    /**
     * タグ管理モーダルを閉じる
     */
    closeTagManager() {
        const modal = document.getElementById('tagManagerModal');
        if (modal) {
            modal.remove();
        }
    },

    /**
     * テキストエリアの高さを自動調整
     */
    autoResizeTextarea() {
        const textarea = this.elements.memoInput;
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    },

    /**
     * 入力変更ハンドラ
     */
    handleInputChange() {
        const hasContent = this.elements.memoInput.value.trim().length > 0;
        this.elements.sendBtn.disabled = !hasContent;
    },

    /**
     * メモ送信ハンドラ
     */
    handleSend() {
        const content = this.elements.memoInput.value.trim();
        if (!content) return;

        // メモを保存
        const newMemo = Storage.addMemo(content, [...this.state.selectedTags]);

        // 入力欄をクリア
        this.elements.memoInput.value = '';
        this.elements.memoInput.style.height = 'auto';
        this.elements.sendBtn.disabled = true;

        // タグ選択は維持する (User Request)
        this.renderTagSelector(this.elements.tagSearchInput ? this.elements.tagSearchInput.value : '');

        // スムーズに新しいメモを追加 (全体再描画ではなく追加のみ)
        if (newMemo) {
            const memoHtml = this.createMemoCard(newMemo);
            this.elements.memoList.insertAdjacentHTML('beforeend', memoHtml);

            // アニメーションクラスを追加
            const newItem = this.elements.memoList.querySelector(`[data-memo-id="${newMemo.id}"]`);
            if (newItem) {
                newItem.classList.add('new-memo');
                // イベントバインディング
                this.bindMemoItemEvents(newItem);
                // スクロールを下に
                this.elements.memoList.scrollTop = this.elements.memoList.scrollHeight;
            }
            // empty状態を隠す
            this.elements.emptyState.classList.add('hidden');
        }

        // フィルタのカウントも更新
        this.renderFilterTags();
    },

    /**
     * メモアイテムにイベントをバインド
     */
    bindMemoItemEvents(item) {
        const bubble = item.querySelector('.memo-bubble');
        if (bubble) {
            const showMenu = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hideContextMenu();

                const memoId = item.dataset.memoId;
                const rect = bubble.getBoundingClientRect();

                // 少し遅延してメニュー表示（hideが完了してから）
                requestAnimationFrame(() => {
                    this.showContextMenu(rect, memoId);
                });
            };

            bubble.addEventListener('click', showMenu);
            bubble.addEventListener('contextmenu', showMenu);
        }
    },

    /**
     * コンテキストメニューを表示
     */
    showContextMenu(targetRect, memoId) {
        const menuHtml = `
            <div id="contextMenu" class="context-menu">
                <button class="context-menu-item copy" data-id="${memoId}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    <span>コピー</span>
                </button>
                <div class="context-divider"></div>
                <button class="context-menu-item edit" data-id="${memoId}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    <span>編集</span>
                </button>
                <div class="context-divider"></div>
                <button class="context-menu-item delete" data-id="${memoId}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                    <span>削除</span>
                </button>
            </div>
        `;

        // オーバーレイ
        const overlayHtml = `<div id="contextMenuOverlay" class="context-menu-overlay"></div>`;

        document.body.insertAdjacentHTML('beforeend', overlayHtml);
        document.body.insertAdjacentHTML('beforeend', menuHtml);

        const menu = document.getElementById('contextMenu');
        const overlay = document.getElementById('contextMenuOverlay');

        // 位置計算: バブルの右端に合わせ、バブルの上に表示
        const menuRect = menu.getBoundingClientRect();
        let top = targetRect.top - menuRect.height - 6;
        let left = targetRect.right - menuRect.width;

        if (top < 10) {
            top = targetRect.bottom + 6;
        }
        if (left < 10) {
            left = 10;
        }

        menu.style.top = `${top}px`;
        menu.style.left = `${left}px`;
        menu.style.right = 'auto';
        menu.classList.add('visible');

        // イベント
        overlay.addEventListener('click', () => this.hideContextMenu());

        menu.querySelector('.copy').addEventListener('click', () => {
            const memos = Storage.getMemos();
            const memo = memos.find(m => m.id === memoId);
            if (memo) {
                const cleanContent = memo.content.replace(/\n\n/g, '\n');
                navigator.clipboard.writeText(cleanContent).then(() => this.hideContextMenu());
            }
        });

        menu.querySelector('.edit').addEventListener('click', () => {
            this.hideContextMenu();
            this.openEditModal(memoId);
        });

        menu.querySelector('.delete').addEventListener('click', () => {
            this.hideContextMenu();
            this.confirmDeleteMemo(memoId);
        });
    },

    /**
     * コンテキストメニューを閉じる
     */
    hideContextMenu() {
        const menu = document.getElementById('contextMenu');
        const overlay = document.getElementById('contextMenuOverlay');
        if (menu) menu.remove();
        if (overlay) overlay.remove();
    },



    /**
     * タグ選択エリアを描画 (階層スタック表示)
     */
    renderTagSelector(filterText = '') {
        // 状態初期化 (初回のみ)
        if (!this.state.activeTagPath) this.state.activeTagPath = [];

        const tags = Tags.getTags();
        const selector = this.elements.tagSelector;
        selector.innerHTML = '';
        selector.classList.add('stacked-selector');

        // フィルタテキストがある場合はフラットに表示
        if (filterText.trim()) {
            const filteredTags = tags.filter(t =>
                t.name.toLowerCase().includes(filterText.toLowerCase().trim())
            );

            const listDiv = document.createElement('div');
            listDiv.className = 'tag-layer-row'; // Use same styling

            filteredTags.forEach(tag => {
                const btn = this.createTagChipv(tag);
                listDiv.appendChild(btn);
            });
            selector.appendChild(listDiv);
            return;
        }

        // 階層データ構築
        const layers = [];

        // Layer 0: ルート
        const roots = tags.filter(t => !t.parentId);
        if (roots.length > 0) layers.push(roots);

        // Active Pathに基づいて子階層を追加
        for (const parentId of this.state.activeTagPath) {
            const children = tags.filter(t => t.parentId === parentId);
            if (children.length > 0) {
                layers.push(children);
            }
        }

        // スタック描画（下から上へ）
        layers.forEach((layerTags) => {
            const layerDiv = document.createElement('div');
            layerDiv.className = 'tag-layer-row';

            layerTags.forEach(tag => {
                const btn = this.createTagChipv(tag);
                layerDiv.appendChild(btn);
            });

            selector.appendChild(layerDiv);
        });
    },

    /**
     * タグクリックハンドラ (階層移動 & 選択)
     */
    handleTagClick(tag) {
        // 1. 選択状態トグル
        this.toggleTag(tag.id);

        // 2. 階層ナビゲーション (改良版: 親行は維持)
        const tags = Tags.getTags();
        const hasChildren = tags.some(t => t.parentId === tag.id);

        if (hasChildren) {
            // 子供がいるタグをクリック -> そのタグをパスに追加
            if (!this.state.activeTagPath.includes(tag.id)) {
                // 同じ階層の他のタグがあればそこで切る (兄弟間の切り替え)
                const tagDepth = Tags.getTagDepth(tag.id);
                // 現在のパスを同じ深さまで切る
                let newPath = [];
                for (const pathId of this.state.activeTagPath) {
                    if (Tags.getTagDepth(pathId) < tagDepth) {
                        newPath.push(pathId);
                    } else {
                        break;
                    }
                }
                newPath.push(tag.id);
                this.state.activeTagPath = newPath;
            }
        } else {
            // 末端タグ -> パスは親までのみ維持
            const tagDepth = Tags.getTagDepth(tag.id);
            let newPath = [];
            for (const pathId of this.state.activeTagPath) {
                if (Tags.getTagDepth(pathId) < tagDepth) {
                    newPath.push(pathId);
                } else {
                    break;
                }
            }
            this.state.activeTagPath = newPath;
        }
        this.renderTagSelector(this.elements.tagSearchInput ? this.elements.tagSearchInput.value : '');
    },

    /**
     * タグチップ要素を作成
     */
    createTagChipv(tag) {
        const btn = document.createElement('button');
        btn.className = 'tag-chip';
        btn.textContent = tag.name;

        if (this.state.selectedTags.includes(tag.id)) {
            btn.classList.add('selected');
            btn.style.backgroundColor = tag.color;
            btn.style.color = '#fff';
        } else {
            // 非選択時: タグカラーをアクセントとして使用（背景はCSSのvar(--bg-input)）
            btn.style.borderColor = `${tag.color}44`; // 透過度の低いボーダー
        }

        if (this.state.activeTagPath.includes(tag.id)) {
            btn.classList.add('path-active');
            btn.style.boxShadow = `0 0 0 2px var(--bg-card), 0 0 0 3px ${tag.color}`;
        }

        btn.onclick = () => this.handleTagClick(tag);
        return btn;
    },

    /**
     * タグ選択をトグル (単一選択モード)
     */
    toggleTag(tagId) {
        if (this.state.selectedTags.includes(tagId)) {
            // 選択解除
            this.state.selectedTags = [];
        } else {
            // 新規選択 (他はクリア)
            this.state.selectedTags = [tagId];
        }
    },

    /**
     * フィルタタグを描画 (階層表示)
     */
    renderFilterTags() {
        const memos = Storage.getMemos();
        const counts = Tags.getTagCounts(memos);
        const tags = Tags.getTags(); // Already sorted

        // 階層構造を構築
        const buildTree = (allTags) => {
            const tree = [];
            const map = {};

            allTags.forEach(tag => {
                map[tag.id] = { ...tag, children: [] };
            });

            allTags.forEach(tag => {
                if (tag.parentId && map[tag.parentId]) {
                    map[tag.parentId].children.push(map[tag.id]);
                } else {
                    tree.push(map[tag.id]);
                }
            });
            return tree;
        };

        const tagTree = buildTree(tags);

        // 再帰的にHTML生成
        const renderTree = (nodes, level = 0) => {
            let html = '';
            nodes.forEach(node => {
                const indent = level * 16;
                const isSelected = this.state.currentFilter === node.id;
                const hasChildren = node.children.length > 0;
                const isExpanded = this.state.expandedTags.has(node.id);

                const toggleBtn = hasChildren
                    ? `<span class="filter-toggle ${isExpanded ? 'expanded' : ''}" onclick="event.stopPropagation(); App.toggleTagExpansion('${node.id}')">▶</span>`
                    : `<span class="filter-toggle placeholder"></span>`;

                html += `
                    <div class="filter-item ${isSelected ? 'active' : ''}" 
                         data-tag-id="${node.id}" 
                         onclick="App.handleFilterClick('${node.id}')"
                         style="padding-left: ${8 + indent}px;">
                        <div class="filter-item-left">
                            ${toggleBtn}
                            <span class="filter-color-dot" style="background: ${node.color}"></span>
                            <span class="filter-name">${node.name}</span>
                            <span class="count" style="color: var(--text-muted); font-size: 0.8em; margin-left: 4px;">${counts[node.id] || 0}</span>
                        </div>
                        ${isSelected ? '<span class="filter-check">✓</span>' : ''}
                    </div>
                `;

                if (hasChildren && isExpanded) {
                    html += renderTree(node.children, level + 1);
                }
            });
            return html;
        };

        // "すべて" の行
        let html = `
            <div class="filter-item ${this.state.currentFilter === 'all' ? 'active' : ''}" data-tag-id="all" onclick="App.handleFilterClick('all')">
                <div class="filter-item-left">
                    <span class="filter-color-dot" style="background: var(--text-secondary)"></span>
                    <span class="filter-name">すべて</span>
                    <span class="count" style="color: var(--text-muted); font-size: 0.8em; margin-left: 4px;">${counts.all}</span>
                </div>
                <!-- チェックマークは非表示にしてもよいが、一旦維持 -->
                ${this.state.currentFilter === 'all' ? '<span class="filter-check">✓</span>' : ''}
            </div>
        `;

        html += renderTree(tagTree);

        // Click handler for filter items is needed because we added onclick in HTML string
        // But previously it was delegated? No, line 265 in original Code (not shown here) handled click?
        // Wait, I need to check if there is an existing click handler for .filter-item.
        // There is 'handleFilterClick' method?
        // Let's implement handleFilterClick properly if it doesn't exist or update delegation.
        // Actually, in `init`, there might be delegation.
        // I will add `handleFilterClick` to App and use inline onclick for simplicity as I did above.

        this.elements.filterTags.innerHTML = html;
    },

    handleFilterClick(tagId) {
        this.state.currentFilter = tagId;
        this.renderMemos();
        this.renderFilterTags();
    },



    /**
     * メモ一覧を描画
     */
    renderMemos() {
        let allMemos = Storage.getMemos();

        // カレンダーフィルタ適用
        if (this.state.calendarFilter) {
            const cf = this.state.calendarFilter;
            allMemos = allMemos.filter(m => {
                const d = new Date(m.createdAt);
                if (cf.month === null && cf.day === null) {
                    // 年フィルタ
                    return d.getFullYear() === cf.year;
                }
                if (cf.day === null) {
                    // 月フィルタ
                    return d.getFullYear() === cf.year && d.getMonth() === cf.month;
                }
                // 日フィルタ
                return d.getFullYear() === cf.year &&
                    d.getMonth() === cf.month &&
                    d.getDate() === cf.day;
            });
        }

        const filteredMemos = Search.searchAndFilter(
            allMemos,
            this.state.searchQuery,
            this.state.currentFilter
        );

        // 空状態の表示/非表示
        if (filteredMemos.length === 0) {
            this.elements.emptyState.classList.remove('hidden');
            // メモアイテムを全て削除
            const items = this.elements.memoList.querySelectorAll('.memo-item');
            items.forEach(item => item.remove());
            return;
        }

        this.elements.emptyState.classList.add('hidden');

        // LINE風: 古いものが上、新しいものが下
        const sortedMemos = [...filteredMemos].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const html = sortedMemos.map(memo => this.createMemoCard(memo)).join('');

        // 既存のカードを削除してから新しいものを追加
        const existingItems = this.elements.memoList.querySelectorAll('.memo-item');
        existingItems.forEach(item => item.remove());

        this.elements.memoList.insertAdjacentHTML('beforeend', html);

        // イベントバインディング (モバイルタップ対応含む)
        this.elements.memoList.querySelectorAll('.memo-item').forEach(item => {
            this.bindMemoItemEvents(item);
        });
        // スクロールはユーザー操作に任せる (自動スクロールは削除)
    },


    /**
     * テキストをそのまま返す（CSSで改行を制御する）
     */
    formatContent(text) {
        return text;
    },

    /**
     * メモカードHTMLを作成
     */
    createMemoCard(memo) {
        const date = new Date(memo.createdAt);
        const timeStr = this.formatTimeShort(date);

        // タグの階層構造を生成（親タグも含む完全な系譜）
        const tagsHtml = (() => {
            if (!memo.tags || memo.tags.length === 0) return '';

            // 全タグの系譜を取得して結合
            let allTagsInLineage = [];
            memo.tags.forEach(tagId => {
                const lineage = Tags.getTagLineage(tagId);
                allTagsInLineage = [...allTagsInLineage, ...lineage];
            });

            // 重複除去 (IDで判定)
            const uniqueTags = [];
            const seenIds = new Set();
            allTagsInLineage.forEach(tag => {
                if (!seenIds.has(tag.id)) {
                    seenIds.add(tag.id);
                    uniqueTags.push(tag);
                }
            });

            // ツリー順 (DFS) でソート
            const sortedTags = [];
            const buildSorted = (nodes) => {
                nodes.sort((a, b) => a.name.localeCompare(b.name));
                nodes.forEach(node => {
                    sortedTags.push(node);
                    const children = uniqueTags.filter(t => t.parentId === node.id);
                    buildSorted(children);
                });
            };
            const roots = uniqueTags.filter(t => !t.parentId || !uniqueTags.find(p => p.id === t.parentId));
            buildSorted(roots);

            return `
                <div class="memo-tags-lineage">
                    ${sortedTags.map(tag => {
                const depth = Tags.getTagDepth(tag.id);
                const indent = depth > 0 ? `padding-left: ${depth * 8}px;` : '';
                return `
                        <div class="tag-line-item" style="${indent}">
                            <span class="tag-line-dot" style="background: ${tag.color}"></span>
                            <span class="tag-line-name">${this.escapeHtml(tag.name)}</span>
                        </div>`;
            }).join('')}
                </div>
            `;
        })();

        const formattedContent = this.formatContent(memo.content);

        // レイアウト: [Time] [Tags] [Bubble]
        // Flexbox container will reverse row for right alignment, so HTML order: Time, Tags, Bubble
        // But visual order: Time -> Tags -> Bubble (Right aligned)
        // Wait, justify-content: flex-end.
        // Item 1 (leftmost visually): Time
        // Item 2: Tags
        // Item 3 (rightmost): Bubble

        return `
            <div class="memo-item" data-memo-id="${memo.id}">
                <div class="memo-time-side">${timeStr}</div>
                ${tagsHtml}
                <div class="memo-bubble"><span class="memo-bubble-content">${this.escapeHtml(formattedContent)}</span></div>
            </div>
        `;
    },


    /**
     * 短い時間フォーマット（LINE風）
     */
    formatTimeShort(date) {
        const now = new Date();
        const isToday = date.toDateString() === now.toDateString();
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');

        if (isToday) {
            return `<span class="memo-date">今日</span><span class="memo-time">${hours}:${minutes}</span>`;
        }
        return `<span class="memo-date">${year}/${month}/${day}</span><span class="memo-time">${hours}:${minutes}</span>`;
    },

    /**
     * 日時をフォーマット
     */
    formatDateTime(date) {
        const now = new Date();
        const isToday = date.toDateString() === now.toDateString();

        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');

        if (isToday) {
            return `今日 ${hours}:${minutes}`;
        }

        return `${month}/${day} ${hours}:${minutes}`;
    },

    /**
     * HTMLエスケープ
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * メモを削除
     */
    deleteMemo(id) {
        Storage.deleteMemo(id);
        this.renderMemos();
        this.renderFilterTags();
    },

    /**
     * 削除確認
     */
    confirmDeleteMemo(id) {
        this.showConfirmModal('このメモを削除しますか？', () => {
            this.deleteMemo(id);
        });
    },

    /**
     * カスタム確認モーダルを表示
     */
    showConfirmModal(message, onConfirm) {
        const modalHtml = `
            <div class="modal-overlay confirm-modal" id="confirmModal">
                <div class="modal confirm-dialog">
                    <div class="confirm-message">${message}</div>
                    <div class="confirm-actions">
                        <button class="confirm-btn cancel" id="confirmCancel">キャンセル</button>
                        <button class="confirm-btn ok" id="confirmOk">削除</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = document.getElementById('confirmModal');
        document.getElementById('confirmCancel').addEventListener('click', () => modal.remove());
        document.getElementById('confirmOk').addEventListener('click', () => {
            modal.remove();
            onConfirm();
        });
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    /**
     * 編集モーダルを開く
     */
    openEditModal(memoId) {
        const memos = Storage.getMemos();
        const memo = memos.find(m => m.id === memoId);
        if (!memo) return;

        this.state.editingMemoId = memoId;
        this.state.editTagsSelected = new Set(memo.tags || []);
        this.state.editTagPath = [];

        const allTags = Tags.getTags();
        const buildTree = (tags) => {
            const tree = []; const map = {};
            tags.forEach(t => { map[t.id] = { ...t, children: [] }; });
            tags.forEach(t => {
                if (t.parentId && map[t.parentId]) map[t.parentId].children.push(map[t.id]);
                else tree.push(map[t.id]);
            });
            return tree;
        };

        const modalHtml = `
            <div class="modal-overlay" id="editModal">
                <div class="modal">
                    <div class="modal-header">
                        <h3>メモを編集</h3>
                        <button class="icon-btn-small" id="closeModalBtn">✕</button>
                    </div>
                    <div class="modal-body">
                        <textarea id="editTextarea">${this.escapeHtml(memo.content)}</textarea>
                        <div class="edit-tag-section">
                            <div class="edit-tag-bar">
                                <button class="tag-search-toggle-btn" id="editTagSearchToggle">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                    </svg>
                                </button>
                                <input type="text" id="editTagSearchInput" class="tag-search-input" placeholder="タグを検索..." autocomplete="off">
                                <div class="tag-selector stacked-selector" id="editTagSelector"></div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="modal-btn cancel" id="cancelEditBtn">キャンセル</button>
                        <button class="modal-btn save" id="saveEditBtn">保存</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // タグセレクター描画
        this.renderEditTagSelector('');

        // タグ検索トグル
        document.getElementById('editTagSearchToggle').addEventListener('click', () => {
            const input = document.getElementById('editTagSearchInput');
            if (input) {
                input.classList.toggle('expanded');
                if (input.classList.contains('expanded')) {
                    input.focus();
                } else {
                    input.value = '';
                    this.renderEditTagSelector('');
                }
            }
        });

        // タグ検索入力
        document.getElementById('editTagSearchInput').addEventListener('input', (e) => {
            this.renderEditTagSelector(e.target.value);
        });

        // イベントバインディング
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeEditModal());
        document.getElementById('cancelEditBtn').addEventListener('click', () => this.closeEditModal());
        document.getElementById('saveEditBtn').addEventListener('click', () => this.saveEdit());

        // オーバーレイクリックで閉じる
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.closeEditModal();
            }
        });

        // テキストエリアにフォーカス
        document.getElementById('editTextarea').focus();
    },

    /**
     * 編集モーダルのタグセレクターを描画
     */
    renderEditTagSelector(filterText = '') {
        const tags = Tags.getTags();
        const selector = document.getElementById('editTagSelector');
        if (!selector) return;
        selector.innerHTML = '';

        const buildTree = (allTags) => {
            const tree = []; const map = {};
            allTags.forEach(t => { map[t.id] = { ...t, children: [] }; });
            allTags.forEach(t => {
                if (t.parentId && map[t.parentId]) map[t.parentId].children.push(map[t.id]);
                else tree.push(map[t.id]);
            });
            return tree;
        };

        // 検索フィルタ
        if (filterText.trim()) {
            const filtered = tags.filter(t => t.name.toLowerCase().includes(filterText.toLowerCase()));
            const layer = document.createElement('div');
            layer.className = 'tag-layer';
            filtered.forEach(tag => {
                const chip = document.createElement('span');
                chip.className = 'tag-chip' + (this.state.editTagsSelected.has(tag.id) ? ' selected' : '');
                chip.style.cssText = `background: ${tag.color}22; color: ${tag.color}; border: 1px solid ${tag.color}44;`;
                if (this.state.editTagsSelected.has(tag.id)) {
                    chip.style.cssText = `background: ${tag.color}; color: white; border: 1px solid ${tag.color};`;
                }
                chip.textContent = tag.name;
                chip.addEventListener('click', () => {
                    // 単一選択: 同じタグを押したら解除、違うタグなら切替
                    if (this.state.editTagsSelected.has(tag.id)) {
                        this.state.editTagsSelected.clear();
                    } else {
                        this.state.editTagsSelected.clear();
                        this.state.editTagsSelected.add(tag.id);
                    }
                    this.renderEditTagSelector(filterText);
                });
                layer.appendChild(chip);
            });
            selector.appendChild(layer);
            return;
        }

        // 階層表示
        const tree = buildTree(tags);
        const path = this.state.editTagPath || [];
        let currentNodes = tree;
        for (const pid of path) {
            const parent = currentNodes.find(n => n.id === pid);
            if (parent && parent.children.length > 0) currentNodes = parent.children;
            else break;
        }

        const layer = document.createElement('div');
        layer.className = 'tag-layer';

        // 戻るボタン
        if (path.length > 0) {
            const back = document.createElement('span');
            back.className = 'tag-chip back-chip';
            back.textContent = '◀ 戻る';
            back.addEventListener('click', () => {
                this.state.editTagPath.pop();
                this.renderEditTagSelector(filterText);
            });
            layer.appendChild(back);
        }

        currentNodes.forEach(node => {
            const chip = document.createElement('span');
            chip.className = 'tag-chip' + (this.state.editTagsSelected.has(node.id) ? ' selected' : '');
            chip.style.cssText = `background: ${node.color}22; color: ${node.color}; border: 1px solid ${node.color}44;`;
            if (this.state.editTagsSelected.has(node.id)) {
                chip.style.cssText = `background: ${node.color}; color: white; border: 1px solid ${node.color};`;
            }
            chip.textContent = node.name;
            chip.addEventListener('click', () => {
                // 単一選択: 同じタグを押したら解除、違うタグなら切替
                if (this.state.editTagsSelected.has(node.id)) {
                    this.state.editTagsSelected.clear();
                } else {
                    this.state.editTagsSelected.clear();
                    this.state.editTagsSelected.add(node.id);
                }
                this.renderEditTagSelector(filterText);
            });
            layer.appendChild(chip);

            if (node.children.length > 0) {
                const arrow = document.createElement('span');
                arrow.className = 'tag-chip-arrow';
                arrow.style.cssText = `color: white; border: 1px solid ${node.color}; background: transparent;`;
                arrow.innerHTML = '▶ ...';
                arrow.title = `${node.name} の子タグを表示`;
                arrow.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.state.editTagPath.push(node.id);
                    this.renderEditTagSelector(filterText);
                });
                layer.appendChild(arrow);
            }
        });

        selector.appendChild(layer);
    },

    /**
     * 編集モーダルを閉じる
     */
    closeEditModal() {
        const modal = document.getElementById('editModal');
        if (modal) {
            modal.remove();
        }
        this.state.editingMemoId = null;
    },

    /**
     * 編集を保存
     */
    saveEdit() {
        const textarea = document.getElementById('editTextarea');
        const newContent = textarea.value.trim();

        if (newContent && this.state.editingMemoId) {
            const newTags = [...this.state.editTagsSelected];
            Storage.updateMemo(this.state.editingMemoId, newContent, newTags);
            this.closeEditModal();
            this.renderMemos();
        }
    },

    /**
     * 検索パネルを開閉
     */
    toggleSearchPanel(show = null) {
        const isHidden = this.elements.searchPanel.classList.contains('hidden');
        const shouldShow = show !== null ? show : isHidden;

        if (shouldShow) {
            this.elements.searchPanel.classList.remove('hidden');
            this.elements.filterPanel.classList.add('hidden');
            const calPanel = document.getElementById('calendarPanel');
            if (calPanel) calPanel.remove();
            this.elements.searchInput.focus();
        } else {
            this.elements.searchPanel.classList.add('hidden');
        }
    },

    /**
     * フィルタパネルを開閉
     */
    toggleFilterPanel(show = null) {
        const isHidden = this.elements.filterPanel.classList.contains('hidden');
        const shouldShow = show !== null ? show : isHidden;

        if (shouldShow) {
            this.elements.filterPanel.classList.remove('hidden');
            this.elements.searchPanel.classList.add('hidden');
            const calPanel = document.getElementById('calendarPanel');
            if (calPanel) calPanel.remove();
        } else {
            this.elements.filterPanel.classList.add('hidden');
        }
    },

    /**
     * カレンダーパネル開閉
     */
    toggleCalendarPanel() {
        const existingPanel = document.getElementById('calendarPanel');
        if (existingPanel) {
            existingPanel.remove();
            return;
        }

        // 他のパネルを閉じる
        this.elements.searchPanel.classList.add('hidden');
        this.elements.filterPanel.classList.add('hidden');

        if (!this.state.calendarYear) {
            const now = new Date();
            this.state.calendarYear = now.getFullYear();
            this.state.calendarMonth = now.getMonth();
        }
        if (!this.state.calendarView) {
            this.state.calendarView = 'month';
        }
        this.renderCalendarPanel();
    },

    /**
     * カレンダーパネル描画
     */
    renderCalendarPanel() {
        let existingPanel = document.getElementById('calendarPanel');
        if (existingPanel) existingPanel.remove();

        const year = this.state.calendarYear;
        const month = this.state.calendarMonth;
        const memos = Storage.getMemos();

        // メモがある日を取得
        const memoDates = new Set();
        memos.forEach(m => {
            const d = new Date(m.createdAt);
            memoDates.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
        });

        let content = '';
        if (this.state.calendarView === 'year') {
            // 年表示 (12ヶ月グリッド)
            content = `
                <div class="calendar-header">
                    <button class="cal-nav" onclick="App.calendarPrevYear()">◀</button>
                    <span class="cal-title" onclick="App.calendarFilterYear()" style="cursor:pointer;">${year}年</span>
                    <button class="cal-nav" onclick="App.calendarNextYear()">▶</button>
                </div>
                <div class="calendar-year-grid">
                    ${Array.from({ length: 12 }, (_, i) => {
                const hasM = memos.some(m => {
                    const d = new Date(m.createdAt);
                    return d.getFullYear() === year && d.getMonth() === i;
                });
                return `<button class="cal-month-btn ${hasM ? 'has-memo' : ''}" onclick="App.calendarGoToMonth(${i})">${i + 1}月</button>`;
            }).join('')}
                </div>
            `;
        } else {
            // 月表示 (カレンダーグリッド)
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const today = new Date();

            let daysHtml = '';
            for (let i = 0; i < firstDay; i++) daysHtml += '<div class="cal-day empty"></div>';
            for (let d = 1; d <= daysInMonth; d++) {
                const key = `${year}-${month}-${d}`;
                const hasMemo = memoDates.has(key);
                const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
                const isSelected = this.state.calendarFilter &&
                    this.state.calendarFilter.year === year &&
                    this.state.calendarFilter.month === month &&
                    this.state.calendarFilter.day === d;
                daysHtml += `<button class="cal-day ${hasMemo ? 'has-memo' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" onclick="App.calendarSelectDay(${d})">${d}</button>`;
            }

            content = `
                <div class="calendar-header">
                    <button class="cal-nav" onclick="App.calendarPrevMonth()">◀</button>
                    <div class="cal-title-group">
                        <span class="cal-title cal-title-year" onclick="App.calendarSetView('year')">${year}年</span>
                        <span class="cal-title cal-title-month" onclick="App.calendarFilterMonth()">${month + 1}月</span>
                    </div>
                    <button class="cal-nav" onclick="App.calendarNextMonth()">▶</button>
                </div>
                <div class="calendar-weekdays">
                    <span>日</span><span>月</span><span>火</span><span>水</span><span>木</span><span>金</span><span>土</span>
                </div>
                <div class="calendar-grid">${daysHtml}</div>
            `;
        }

        const panelHtml = `<div id="calendarPanel" class="calendar-panel">${content}</div>`;
        this.elements.memoList.insertAdjacentHTML('beforebegin', panelHtml);
    },

    calendarPrevMonth() {
        this.state.calendarMonth--;
        if (this.state.calendarMonth < 0) { this.state.calendarMonth = 11; this.state.calendarYear--; }
        this.renderCalendarPanel();
    },
    calendarNextMonth() {
        this.state.calendarMonth++;
        if (this.state.calendarMonth > 11) { this.state.calendarMonth = 0; this.state.calendarYear++; }
        this.renderCalendarPanel();
    },
    calendarPrevYear() {
        this.state.calendarYear--;
        this.renderCalendarPanel();
    },
    calendarNextYear() {
        this.state.calendarYear++;
        this.renderCalendarPanel();
    },
    calendarSetView(view) {
        this.state.calendarView = view;
        this.renderCalendarPanel();
    },
    calendarGoToMonth(month) {
        this.state.calendarMonth = month;
        this.state.calendarView = 'month';
        this.renderCalendarPanel();
    },
    calendarSelectDay(day) {
        this.state.calendarFilter = {
            year: this.state.calendarYear,
            month: this.state.calendarMonth,
            day: day
        };
        // カレンダーを閉じる
        const panel = document.getElementById('calendarPanel');
        if (panel) panel.remove();
        this.renderMemos();
        // スクロールを一番下に
        this.elements.memoList.scrollTop = this.elements.memoList.scrollHeight;
    },
    calendarFilterMonth() {
        // この月のメモを表示 (日をnullにすることで月全体)
        this.state.calendarFilter = {
            year: this.state.calendarYear,
            month: this.state.calendarMonth,
            day: null
        };
        const panel = document.getElementById('calendarPanel');
        if (panel) panel.remove();
        this.renderMemos();
    },
    calendarFilterYear() {
        // この年のメモを表示 (monthもdayもnull)
        this.state.calendarFilter = {
            year: this.state.calendarYear,
            month: null,
            day: null
        };
        const panel = document.getElementById('calendarPanel');
        if (panel) panel.remove();
        this.renderMemos();
    },
    calendarClearFilter() {
        this.state.calendarFilter = null;
        this.renderCalendarPanel();
        this.renderMemos();
    }
};

// DOMロード後に初期化
document.addEventListener('DOMContentLoaded', () => App.init());

// Service Worker登録
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then((registration) => {
                console.log('ServiceWorker registered:', registration.scope);
            })
            .catch((error) => {
                console.log('ServiceWorker registration failed:', error);
            });
    });
}

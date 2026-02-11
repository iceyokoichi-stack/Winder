/**
 * Storage Module - LocalStorage管理
 */
const Storage = {
    KEYS: {
        MEMOS: 'quickmemo_memos',
        TAG_SETTINGS: 'quickmemo_tag_settings'
    },

    /**
     * メモを取得
     * @returns {Array} メモ配列
     */
    getMemos() {
        try {
            const data = localStorage.getItem(this.KEYS.MEMOS);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Failed to get memos:', e);
            return [];
        }
    },

    /**
     * メモを保存
     * @param {Array} memos メモ配列
     */
    saveMemos(memos) {
        try {
            localStorage.setItem(this.KEYS.MEMOS, JSON.stringify(memos));
        } catch (e) {
            console.error('Failed to save memos:', e);
        }
    },

    /**
     * 新しいメモを追加
     * @param {string} content メモ内容
     * @param {Array} tags タグ配列
     * @returns {Object} 追加されたメモ
     */
    addMemo(content, tags = []) {
        const memos = this.getMemos();
        const newMemo = {
            id: Date.now().toString(),
            content: content.trim(),
            tags: tags,
            createdAt: new Date().toISOString()
        };
        memos.unshift(newMemo);
        this.saveMemos(memos);
        return newMemo;
    },

    /**
     * メモを削除
     * @param {string} id メモID
     */
    deleteMemo(id) {
        const memos = this.getMemos();
        const filtered = memos.filter(memo => memo.id !== id);
        this.saveMemos(filtered);
    },

    /**
     * メモを更新
     * @param {string} id メモID
     * @param {string} newContent 新しい内容
     * @param {Array|null} newTags 新しいタグ配列 (nullの場合は変更しない)
     */
    updateMemo(id, newContent, newTags = null) {
        const memos = this.getMemos();
        const index = memos.findIndex(memo => memo.id === id);
        if (index > -1) {
            memos[index].content = newContent.trim();
            if (newTags !== null) {
                memos[index].tags = newTags;
            }
            memos[index].updatedAt = new Date().toISOString();
            this.saveMemos(memos);
        }
    },

    /**
     * タグ設定を取得
     * @returns {Object|null} タグ設定
     */
    getTagSettings() {
        try {
            const data = localStorage.getItem(this.KEYS.TAG_SETTINGS);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Failed to get tag settings:', e);
            return null;
        }
    },

    /**
     * タグ設定を保存
     * @param {Object} settings タグ設定
     */
    saveTagSettings(settings) {
        try {
            localStorage.setItem(this.KEYS.TAG_SETTINGS, JSON.stringify(settings));
        } catch (e) {
            console.error('Failed to save tag settings:', e);
        }
    }
};

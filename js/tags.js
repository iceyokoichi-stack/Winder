/**
 * Tags Module - タグ管理
 */
const Tags = {
    // デフォルトタグ設定
    DEFAULT_TAGS: [
        { id: 'work', name: '仕事', color: '#818cf8', parentId: null },
        { id: 'anime', name: 'アニメ', color: '#f472b6', parentId: null },
        { id: 'drama', name: 'ドラマ', color: '#2dd4bf', parentId: null },
        { id: 'movie', name: '映画', color: '#fbbf24', parentId: null },
        { id: 'manga', name: 'マンガ', color: '#a78bfa', parentId: null },
        { id: 'shopping', name: '買物', color: '#4ade80', parentId: null },
        { id: 'other', name: 'その他', color: '#9ca3af', parentId: null }
    ],

    /**
     * ソートされたタグ一覧を取得
     * @returns {Array} タグ配列
     */
    getTags() {
        const customTags = Storage.getTagSettings();
        const tags = customTags || this.DEFAULT_TAGS;
        return this.sortTags(tags);
    },

    /**
     * タグをソート (数字 > アルファベット > かな/カナ > 漢字/その他)
     */
    sortTags(tags) {
        const getCharType = (str) => {
            if (!str) return 5;
            const char = str[0];
            if (/[0-9]/.test(char)) return 1;
            if (/[a-zA-Z]/.test(char)) return 2;
            if (/[\u3040-\u309F\u30A0-\u30FF]/.test(char)) return 3; // Hiragana/Katakana
            return 4; // Kanji/Other
        };

        return tags.sort((a, b) => {
            const typeA = getCharType(a.name);
            const typeB = getCharType(b.name);

            if (typeA !== typeB) {
                return typeA - typeB;
            }

            // 同種の場合は文字コード順 (Intl.Collatorで自然な順序)
            return a.name.localeCompare(b.name, 'ja', { numeric: true });
        });
    },

    /**
     * タグIDから名前を取得
     * @param {string} tagId タグID
     * @returns {string} タグ名
     */
    getTagName(tagId) {
        const tags = this.getTags();
        const tag = tags.find(t => t.id === tagId);
        return tag ? tag.name : tagId;
    },

    /**
     * タグIDから色を取得
     * @param {string} tagId タグID
     * @returns {string} タグの色
     */
    getTagColor(tagId) {
        const tags = this.getTags();
        const tag = tags.find(t => t.id === tagId);
        return tag ? tag.color : '#6b7280';
    },

    /**
     * タグごとのメモ数を取得
     * @param {Array} memos メモ配列
     * @returns {Object} タグID -> 件数のマップ
     */
    getTagCounts(memos) {
        const counts = { all: memos.length };
        this.getTags().forEach(tag => {
            counts[tag.id] = memos.filter(memo =>
                memo.tags && memo.tags.includes(tag.id)
            ).length;
        });
        return counts;
    },

    /**
     * カスタムタグを保存
     * @param {Array} tags タグ配列
     */
    saveTags(tags) {
        Storage.saveTagSettings(tags);
    },

    /**
     * タグを追加
     * @param {string} name タグ名
     * @param {string} color カラーコード
     * @param {string|null} parentId 親タグID
     * @returns {Object} 作成されたタグ
     */
    addTag(name, color, parentId = null) {
        const tags = Storage.getTagSettings() || this.DEFAULT_TAGS;

        const newTag = {
            id: 'tag_' + Date.now(),
            name: name,
            color: color,
            parentId: parentId
        };
        tags.push(newTag);
        this.saveTags(tags);
        return newTag;
    },

    /**
     * タグを更新
     * @param {string} id タグID
     * @param {string} name 新しい名前
     * @param {string} color 新しい色
     * @param {string|null} parentId 新しい親ID
     */
    updateTag(id, name, color, parentId = null) {
        const tags = Storage.getTagSettings() || this.DEFAULT_TAGS;
        const index = tags.findIndex(t => t.id === id);
        if (index > -1) {
            tags[index].name = name;
            tags[index].color = color;
            if (parentId !== undefined) tags[index].parentId = parentId;
            this.saveTags(tags);
        }
    },

    /**
     * タグを削除
     */
    deleteTag(id) {
        const tags = Storage.getTagSettings() || this.DEFAULT_TAGS;
        const newTags = tags.filter(t => t.id !== id);

        // 削除されたタグを親として持っていたタグのparentIdをnullにする
        newTags.forEach(t => {
            if (t.parentId === id) t.parentId = null;
        });

        this.saveTags(newTags);
    },
    /**
     * タグの階層の深さを取得 (0-indexed)
     * @param {string} tagId タグID
     * @returns {number} 深さ (0: ルート, 1: 子, 2: 孫...)
     */
    getTagDepth(tagId) {
        let depth = 0;
        let currentTag = this.getTags().find(t => t.id === tagId);

        while (currentTag && currentTag.parentId) {
            depth++;
            currentTag = this.getTags().find(t => t.id === currentTag.parentId);
        }
        return depth;
    },

    /**
     * 指定されたタグの系譜（ルートからそのタグまでのパス）を取得
     * @param {string} tagId 対象のタグID
     * @returns {Array} タグオブジェクトの配列 [Root, Child, Grandchild...]
     */
    getTagLineage(tagId) {
        const lineage = [];
        let currentTag = this.getTags().find(t => t.id === tagId);

        while (currentTag) {
            lineage.unshift(currentTag); // 先頭に追加（親へ遡るため）
            if (currentTag.parentId) {
                currentTag = this.getTags().find(t => t.id === currentTag.parentId);
            } else {
                currentTag = null;
            }
        }
        return lineage;
    }
};

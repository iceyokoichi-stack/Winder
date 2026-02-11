/**
 * Search Module - 検索・フィルタ
 */
const Search = {
    /**
     * キーワードでメモを検索
     * @param {Array} memos メモ配列
     * @param {string} query 検索キーワード
     * @returns {Array} 検索結果
     */
    searchMemos(memos, query) {
        if (!query || query.trim() === '') {
            return memos;
        }

        const keywords = query.toLowerCase().trim().split(/\s+/);

        return memos.filter(memo => {
            const content = memo.content.toLowerCase();
            // すべてのキーワードが含まれているかチェック
            return keywords.every(keyword => content.includes(keyword));
        });
    },

    /**
     * タグでメモをフィルタ
     * @param {Array} memos メモ配列
     * @param {string} tagId タグID（'all'の場合は全件）
     * @returns {Array} フィルタ結果
     */
    filterByTag(memos, tagId) {
        if (!tagId || tagId === 'all') {
            return memos;
        }

        return memos.filter(memo =>
            memo.tags && memo.tags.includes(tagId)
        );
    },

    /**
     * 検索とフィルタを組み合わせ
     * @param {Array} memos メモ配列
     * @param {string} query 検索キーワード
     * @param {string} tagId タグID
     * @returns {Array} 結果
     */
    searchAndFilter(memos, query, tagId) {
        let results = memos;

        if (tagId && tagId !== 'all') {
            results = this.filterByTag(results, tagId);
        }

        if (query && query.trim() !== '') {
            results = this.searchMemos(results, query);
        }

        return results;
    }
};

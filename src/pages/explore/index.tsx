import { useAtomValue } from "jotai";
import { ArticleItem } from "../../components/items/article";
import { articlesState } from "@/state";
import { useState } from "react";

function ExplorePage() {
  const articles = useAtomValue(articlesState);
  const [selectedCategory, setSelectedCategory] = useState<string>("Tất cả");

  // Tự động lấy danh sách các danh mục hiện có từ các bài viết (không bị trùng lặp)
  const categories = ["Tất cả", ...Array.from(new Set(articles.map(a => a.category).filter(Boolean)))];

  // Lọc bài viết theo danh mục được chọn
  const displayedArticles = selectedCategory === "Tất cả" 
    ? articles 
    : articles.filter(a => a.category === selectedCategory);

  return (
    <div className="flex w-full flex-col space-y-6 py-4 px-4">
      {/* Thanh cuộn ngang chứa các nút lọc danh mục */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${selectedCategory === cat ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Danh sách bài viết */}
      {displayedArticles.map((item, index) => (
        <ArticleItem key={item.id || index} {...item} />
      ))}
    </div>
  );
}

export default ExplorePage;

export interface ChildChapterSummary {
  id: number;
  title: string;
  sortOrder?: number;
  category?: string;
  isPublic?: boolean;
  updatedAt?: string;
}

export interface Note {
  id?: string | number;
  _id?: string;
  title: string;
  content: string;
  category: string;
  technology: string;
  subcategory: string;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  author_name?: string;
  author_id?: number;
  authorId?: number;
  likeCount?: number;
  bookmarkCount?: number;
  commentCount?: number;
  like_count?: number;
  bookmark_count?: number;
  comment_count?: number;
  liked?: boolean;
  bookmarked?: boolean;
  parentId?: number | null;
  parentTitle?: string;
  sortOrder?: number;
  isPinned?: boolean;
  childCount?: number;
  children?: ChildChapterSummary[];
}

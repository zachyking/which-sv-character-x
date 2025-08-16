/**
 * Twitter-related data models and interfaces
 */

export interface Tweet {
  id: string;
  text: string;
  createdAt: Date;
  metrics: TweetMetrics;
  isRetweet: boolean;
  retweetCount?: number;
  likeCount?: number;
  replyCount?: number;
}

export interface TweetMetrics {
  retweetCount: number;
  likeCount: number;
  replyCount: number;
  quoteCount: number;
  impressionCount?: number;
}

export interface TwitterProfile {
  id: string;
  username: string;
  displayName: string;
  description?: string;
  profileImageUrl: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  verified: boolean;
  createdAt: Date;
  location?: string;
  website?: string;
}

export interface TwitterUser {
  id: string;
  username: string;
  displayName: string;
  profileImageUrl: string;
  createdAt: Date;
  lastAnalysisAt?: Date;
  analysisCount: number;
}

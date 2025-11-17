/**
 * AI聊天相关类型定义
 */

/**
 * 项目信息
 */
export interface ProjectVO {
  projectId: number;
  projectName: string;
  projectDescription?: string;
  projectBackground?: string;
  projectGoals?: string;
  expectedOutcome?: string;
  coverImage?: string;
  projectType?: string;
  projectCategory?: string;
  difficultyLevel?: number;
  durationType?: string;
  startDate?: string;
  endDate?: string;
  teamSizeMin?: number;
  teamSizeMax?: number;
  currentMembers?: number;
  status?: string;
  recruitmentStatus?: string;
  visibility?: string;
  approvalMode?: string;
  viewCount?: number;
  likeCount?: number;
  collectCount?: number;
  applyCount?: number;
  isFeatured?: string;
  isUrgent?: string;
  isCredit?: string;
  creatorId?: number;
  mentorId?: number;
  deptId?: number;
}

/**
 * 项目推荐VO
 */
export interface ProjectRecommendationVO {
  project: ProjectVO;
  reason: string;
  matchScore: number;
}

/**
 * 聊天响应VO
 */
export interface ChatResponseVO {
  sessionId?: number;  // 会话ID（新增）
  aiMessage: string;
  recommendations: ProjectRecommendationVO[];
  success: boolean;
  errorMessage?: string;
}

/**
 * 聊天消息DTO
 */
export interface ChatMessageDTO {
  message: string;
  userId?: number;
  sessionId?: number;  // 会话ID（新增）
  onlyPublic?: boolean;
}

/**
 * 聊天消息（用于前端显示）
 */
export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: number;
  recommendations?: ProjectRecommendationVO[];
}

/**
 * AI聊天会话VO
 */
export interface AiChatSessionVO {
  sessionId: number;
  userId: number;
  sessionTitle: string;
  createTime: string;
  updateTime: string;
  remark?: string;
  messageCount?: number;
}

/**
 * AI聊天消息VO
 */
export interface AiChatMessageVO {
  messageId: number;
  sessionId: number;
  messageType: 'user' | 'ai';
  messageContent: string;
  recommendationsJson?: string;
  recommendations?: ProjectRecommendationVO[];
  createTime: string;
}

/**
 * 聊天历史VO
 */
export interface ChatHistoryVO {
  session: AiChatSessionVO;
  messages: AiChatMessageVO[];
}


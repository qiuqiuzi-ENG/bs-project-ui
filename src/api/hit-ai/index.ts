import request from '@/utils/request'
import type { 
  ChatMessageDTO, 
  ChatResponseVO, 
  AiChatSessionVO, 
  ChatHistoryVO 
} from './type'

/**
 * AI项目推荐接口
 * @param data 聊天消息
 */
export function recommendProjects(data: ChatMessageDTO) {
  return request<ChatResponseVO>({
    url: '/ai/chat/recommend',
    method: 'post',
    data: data
  })
}

/**
 * 快速推荐接口（GET方式）
 * @param interest 用户兴趣描述
 * @param onlyPublic 是否只推荐公开项目
 */
export function quickRecommend(interest: string, onlyPublic: boolean = false) {
  return request<ChatResponseVO>({
    url: '/ai/chat/quick-recommend',
    method: 'get',
    params: {
      interest,
      onlyPublic
    }
  })
}

/**
 * 创建新会话
 */
export function createSession() {
  return request<AiChatSessionVO>({
    url: '/ai/chat/session/create',
    method: 'post'
  })
}

/**
 * 获取会话列表
 */
export function getSessionList() {
  return request<AiChatSessionVO[]>({
    url: '/ai/chat/session/list',
    method: 'get'
  })
}

/**
 * 获取会话详情
 */
export function getSessionDetail(sessionId: number) {
  return request<ChatHistoryVO>({
    url: `/ai/chat/session/${sessionId}`,
    method: 'get'
  })
}

/**
 * 删除会话
 */
export function deleteSession(sessionId: number) {
  return request<void>({
    url: `/ai/chat/session/${sessionId}`,
    method: 'delete'
  })
}

/**
 * AI服务健康检查
 */
export function checkAiHealth() {
  return request<string>({
    url: '/ai/chat/health',
    method: 'get'
  })
}


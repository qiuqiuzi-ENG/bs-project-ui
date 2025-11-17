<template>
  <!-- 悬浮聊天机器人 -->
  <div class="floating-chat-bot">
    <!-- 触发按钮 -->
    <transition name="bounce">
      <div 
        v-if="!isOpen" 
        class="chat-trigger" 
        @click="toggleChat"
        :class="{ 'pulse': showPulse }"
      >
        <el-badge :value="unreadCount" :hidden="unreadCount === 0">
          <div class="robot-face">🤖</div>
        </el-badge>
      </div>
    </transition>

    <!-- 打招呼气泡 -->
    <transition name="fade-slide">
      <div v-if="!isOpen && showGreeting" class="greeting-bubble">
        <div class="greeting-text">
          Hi~我是项目推荐AI机器人，有选择困难请使用我！✨
        </div>
        <div class="bubble-arrow"></div>
        <el-icon 
          class="close-greeting" 
          @click="closeGreeting"
          :size="14"
        >
          <Close />
        </el-icon>
      </div>
    </transition>

    <!-- 放大时的遮罩层 -->
    <transition name="fade">
      <div 
        v-if="isOpen && isMaximized" 
        class="chat-overlay"
        @click="toggleMaximize"
      ></div>
    </transition>

    <!-- 聊天窗口 -->
    <transition name="slide-up">
      <div v-if="isOpen" class="chat-window" :class="{ 'maximized': isMaximized, 'with-sidebar': showSidebar }">
        <el-card class="chat-card">
          <template #header>
            <div class="card-header">
              <div class="header-left">
                <el-tooltip content="历史会话" placement="bottom">
                  <el-button 
                    link 
                    @click="toggleSidebar"
                    :icon="ChatLineRound"
                    class="sidebar-toggle"
                    :class="{ active: showSidebar }"
                  />
                </el-tooltip>
                <el-icon :size="20" color="#409EFF"><Service /></el-icon>
                <div class="session-selector" @click.stop="showSessionDropdown = !showSessionDropdown">
                  <span class="selector-text">{{ getCurrentSessionTitle() }}</span>
                  <el-icon class="selector-arrow" :class="{ rotate: showSessionDropdown }">
                    <ArrowDown />
                  </el-icon>
                  
                  <!-- 会话下拉菜单 -->
                  <transition name="fade">
                    <div v-if="showSessionDropdown" class="session-dropdown" @click.stop>
                      <div class="dropdown-current">
                        <el-icon color="#67C23A"><Check /></el-icon>
                        <span>{{ getCurrentSessionTitle() }}</span>
                      </div>
                      <el-divider style="margin: 8px 0" />
                      <div 
                        v-for="session in getRecentSessions().filter(s => s.sessionId !== currentSessionId)"
                        :key="session.sessionId"
                        class="dropdown-item"
                        @click.stop="switchToSession(session.sessionId)"
                      >
                        <span>{{ session.sessionTitle }}</span>
                        <span class="item-time">{{ formatSessionTime(session.updateTime) }}</span>
                      </div>
                      <el-divider style="margin: 8px 0" />
                  <div 
                    v-if="sessionList.length > 3"
                    class="dropdown-footer" 
                    @click.stop="toggleSidebar"
                  >
                    <el-icon><More /></el-icon>
                    <span>查看全部 {{ sessionList.length }} 个会话</span>
                  </div>
                  <div 
                    v-else-if="sessionList.length === 0"
                    class="dropdown-empty"
                  >
                    <span>暂无历史会话</span>
                  </div>
                    </div>
                  </transition>
                </div>
              </div>
              <div class="header-actions">
                <el-tooltip content="新建对话" placement="bottom">
                  <el-button 
                    link 
                    @click="createNewChat"
                    :icon="Plus"
                  />
                </el-tooltip>
                <el-tooltip 
                  :content="isMaximized ? '还原' : '放大'" 
                  placement="bottom"
                >
                  <el-button 
                    link 
                    @click="toggleMaximize"
                    :icon="isMaximized ? CopyDocument : FullScreen"
                  />
                </el-tooltip>
                <el-tooltip content="最小化" placement="bottom">
                  <el-button 
                    link 
                    @click="minimizeChat"
                    :icon="Minus"
                  />
                </el-tooltip>
                <el-tooltip content="关闭" placement="bottom">
                  <el-button 
                    link 
                    @click="closeChat"
                    :icon="Close"
                  />
                </el-tooltip>
              </div>
            </div>
          </template>

          <div class="chat-body">
            <!-- 左侧边栏 -->
            <transition name="slide-sidebar">
              <div v-if="showSidebar" class="chat-sidebar">
                <div class="sidebar-header">
                  <span>历史会话</span>
                  <el-button link :icon="Close" @click="showSidebar = false" size="small" />
                </div>
                
                <!-- 加载中 -->
                <div v-if="isLoadingSessions" class="loading-sessions">
                  <el-icon class="is-loading"><Loading /></el-icon>
                  <span>加载中...</span>
                </div>

                <!-- 会话列表 -->
                <div v-else-if="sessionList.length > 0" class="session-list">
                  <div
                    v-for="session in sessionList"
                    :key="session.sessionId"
                    :class="['session-item', { active: currentSessionId === session.sessionId }]"
                    @click="switchToSession(session.sessionId)"
                  >
                    <div class="session-info">
                      <div class="session-title">
                        <el-icon v-if="currentSessionId === session.sessionId" color="#67C23A">
                          <Check />
                        </el-icon>
                        <span>{{ session.sessionTitle }}</span>
                      </div>
                      <div class="session-time">{{ formatSessionTime(session.updateTime) }}</div>
                    </div>
                    <div class="session-actions" @click.stop>
                      <el-button
                        link
                        type="danger"
                        :icon="Delete"
                        @click="handleDeleteSession(session.sessionId)"
                        size="small"
                      />
                    </div>
                  </div>
                </div>

                <!-- 空状态 -->
                <el-empty
                  v-else
                  description="暂无历史会话"
                  :image-size="80"
                >
                  <template #description>
                    <p style="color: #909399; font-size: 13px;">开始聊天后会自动保存</p>
                  </template>
                  <el-button type="primary" size="small" @click="showSidebar = false">
                    开始聊天
                  </el-button>
                </el-empty>
              </div>
            </transition>

            <!-- 聊天消息区域 -->
            <div class="chat-messages" ref="messagesContainer">
            <!-- 加载历史记录提示 -->
            <div v-if="isLoadingHistory" class="loading-history">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>正在加载历史记录...</span>
            </div>
            
            <!-- 欢迎消息 -->
            <div v-if="messages.length === 0 && !isLoadingHistory" class="welcome-message">
              <div class="welcome-content">
                <el-icon :size="60" color="#409EFF"><Service /></el-icon>
                <p class="welcome-text">你好！我是AI项目助手 👋</p>
                <p class="welcome-desc">告诉我你的兴趣和背景，我会通过对话了解你的需求，然后为你推荐最合适的项目</p>
                <div class="quick-questions">
                  <p class="tips-title">💡 快速开始：</p>
                  <div class="question-grid">
                    <div
                      v-for="(question, index) in quickQuestions"
                      :key="index"
                      class="question-item"
                      @click="useQuickQuestion(question.text)"
                    >
                      <span class="question-icon">{{ question.icon }}</span>
                      <span class="question-text">{{ question.text }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 聊天消息列表 -->
            <div 
              v-for="msg in messages" 
              :key="msg.id" 
              :class="['message-item', msg.type]"
            >
              <div class="message-avatar">
                <el-avatar 
                  v-if="msg.type === 'user'" 
                  :size="32"
                  :src="userAvatar"
                >
                  <el-icon><User /></el-icon>
                </el-avatar>
                <el-avatar 
                  v-else 
                  :size="32"
                  style="background-color: #409EFF;"
                >
                  <el-icon><Service /></el-icon>
                </el-avatar>
              </div>

              <div class="message-content">
                <div class="message-text">{{ msg.content }}</div>
                
                <!-- AI推荐的项目列表（只在有推荐时显示） -->
                <div 
                  v-if="msg.type === 'ai' && msg.recommendations && msg.recommendations.length > 0" 
                  class="recommendations"
                >
                  <el-divider content-position="left">
                    <el-icon><Collection /></el-icon>
                    为你推荐 {{ msg.recommendations.length }} 个项目
                  </el-divider>
                  
                  <div class="project-list">
                    <el-card 
                      v-for="rec in msg.recommendations" 
                      :key="rec.project.projectId"
                      class="project-card"
                      shadow="hover"
                      @click="viewProjectDetail(rec.project.projectId)"
                    >
                      <div class="project-header">
                        <div class="project-title">
                          <el-icon><Folder /></el-icon>
                          <span class="title-ellipsis">{{ rec.project.projectName }}</span>
                        </div>
                        <el-tag 
                          :type="getMatchScoreType(rec.matchScore)"
                          effect="plain"
                          size="small"
                        >
                          {{ rec.matchScore }}%
                        </el-tag>
                      </div>

                      <div class="project-description">
                        {{ rec.project.projectDescription || '暂无描述' }}
                      </div>

                      <div class="project-reason">
                        <el-icon color="#67C23A"><Check /></el-icon>
                        <span>{{ rec.reason }}</span>
                      </div>

                      <div class="project-meta">
                        <el-tag size="small" v-if="rec.project.projectCategory">
                          {{ rec.project.projectCategory }}
                        </el-tag>
                        <el-tag size="small" type="info" v-if="rec.project.projectType">
                          {{ getProjectTypeText(rec.project.projectType) }}
                        </el-tag>
                        <el-tag size="small" type="warning" v-if="rec.project.difficultyLevel">
                          {{ getDifficultyText(rec.project.difficultyLevel) }}
                        </el-tag>
                      </div>
                    </el-card>
                  </div>
                </div>

                <div class="message-time">
                  {{ formatTime(msg.timestamp) }}
                </div>
              </div>
            </div>

            <!-- 加载中提示 -->
            <div v-if="isLoading" class="message-item ai">
              <div class="message-avatar">
                <el-avatar :size="32" style="background-color: #409EFF;">
                  <el-icon><Service /></el-icon>
                </el-avatar>
              </div>
              <div class="message-content">
                <div class="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
            </div>
          </div>

          <!-- 输入区域 -->
          <div class="chat-input">
            <div class="input-wrapper">
              <el-input
                v-model="inputMessage"
                placeholder="告诉我你的兴趣..."
                :rows="1"
                type="textarea"
                maxlength="200"
                @keydown.enter.exact.prevent="handleSend"
                :disabled="isLoading"
                class="chat-textarea"
              />
              <el-button 
                type="primary" 
                :icon="Promotion" 
                @click="handleSend"
                :loading="isLoading"
                :disabled="!inputMessage.trim()"
                size="small"
                class="send-button"
              >
                发送
              </el-button>
            </div>
          </div>
        </el-card>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  ChatDotRound, 
  User, 
  Promotion, 
  Collection, 
  Folder, 
  Check, 
  Close,
  Minus,
  Service,
  FullScreen,
  CopyDocument,
  Plus,
  Loading,
  ChatLineRound,
  Delete,
  ArrowDown,
  More
} from '@element-plus/icons-vue'
import { recommendProjects, getSessionDetail, getSessionList, deleteSession } from '@/api/hit-ai'
import type { ChatMessage, ChatMessageDTO, AiChatSessionVO } from '@/api/hit-ai/type'
import { useRouter } from 'vue-router'

const router = useRouter()

// localStorage 键名
const STORAGE_KEY_SESSION_ID = 'ai-chat-session-id'

// 响应式数据
const isOpen = ref(false)
const showPulse = ref(true)
const showGreeting = ref(true)
const unreadCount = ref(0)
const messages = ref<ChatMessage[]>([])
const inputMessage = ref('')
const isLoading = ref(false)
const isLoadingHistory = ref(false)  // 是否正在加载历史记录
const messagesContainer = ref<HTMLElement>()
const onlyPublic = ref(true)
const userAvatar = ref('')
const isMaximized = ref(false)  // 是否放大
const currentSessionId = ref<number | undefined>(undefined)  // 当前会话ID

// 历史会话相关
const showSidebar = ref(false)  // 是否显示左侧边栏
const sessionList = ref<AiChatSessionVO[]>([])  // 会话列表
const isLoadingSessions = ref(false)  // 是否正在加载会话列表
const showSessionDropdown = ref(false)  // 是否显示顶部会话下拉菜单

// 示例提示（快捷提问）
const quickQuestions = [
  { icon: '🎓', text: '我是编程新手', color: '#67C23A' },
  { icon: '🏆', text: '我想参加竞赛', color: '#E6A23C' },
  { icon: '🤖', text: '推荐人工智能项目', color: '#409EFF' },
  { icon: '🌐', text: '推荐Web开发项目', color: '#409EFF' },
  { icon: '🐍', text: '我有Python基础', color: '#67C23A' },
  { icon: '⏰', text: '我时间比较充裕', color: '#909399' }
]

// 打开/关闭聊天窗口
const toggleChat = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    unreadCount.value = 0
    showPulse.value = false
    showGreeting.value = false
    nextTick(() => {
      scrollToBottom()
    })
  }
}

const closeChat = () => {
  isOpen.value = false
  isMaximized.value = false  // 关闭时重置放大状态
  // 注意：不清空messages和currentSessionId，保持会话持久化
  // 用户关闭窗口后再打开，仍然可以看到之前的聊天记录
}

const minimizeChat = () => {
  isOpen.value = false
  isMaximized.value = false  // 最小化时重置放大状态
}

// 放大/还原对话框
const toggleMaximize = () => {
  isMaximized.value = !isMaximized.value
  nextTick(() => {
    scrollToBottom()
  })
}

// 关闭打招呼气泡
const closeGreeting = () => {
  showGreeting.value = false
}

// 使用快捷提问
const useQuickQuestion = (questionText: string) => {
  inputMessage.value = questionText
  nextTick(() => {
    handleSend()
  })
}

// 初始化时显示脉冲动画并恢复历史会话
onMounted(async () => {
  setTimeout(() => {
    showPulse.value = false
  }, 3000)
  
  // 从 localStorage 恢复会话
  await restoreSession()
})

// 恢复上次的会话
const restoreSession = async () => {
  try {
    const savedSessionId = localStorage.getItem(STORAGE_KEY_SESSION_ID)
    if (savedSessionId) {
      console.log('发现已保存的会话ID:', savedSessionId)
      await loadSessionHistory(Number(savedSessionId))
    }
  } catch (error) {
    console.error('恢复会话失败', error)
  }
}

// 加载历史会话
const loadSessionHistory = async (sessionId: number) => {
  isLoadingHistory.value = true
  try {
    const response = await getSessionDetail(sessionId)
    
    if (response.data && response.data.messages) {
      currentSessionId.value = sessionId
      
      // 将数据库消息转换为前端消息格式
      messages.value = response.data.messages.map(msg => ({
        id: msg.messageId.toString(),
        type: msg.messageType as 'user' | 'ai',
        content: msg.messageContent,
        timestamp: new Date(msg.createTime).getTime(),
        recommendations: msg.recommendations
      }))
      
      console.log(`已加载会话 ${sessionId}，共 ${messages.value.length} 条消息`)
      
      nextTick(() => {
        scrollToBottom()
      })
    }
  } catch (error) {
    console.error('加载历史会话失败', error)
    // 如果加载失败，清除无效的会话ID
    localStorage.removeItem(STORAGE_KEY_SESSION_ID)
    currentSessionId.value = undefined
  } finally {
    isLoadingHistory.value = false
  }
}

// 加载会话列表
const loadSessionList = async () => {
  isLoadingSessions.value = true
  try {
    const response = await getSessionList()
    sessionList.value = response.data || []
    console.log('已加载会话列表，共', sessionList.value.length, '个会话')
  } catch (error) {
    console.error('加载会话列表失败', error)
    ElMessage.error('加载会话列表失败')
  } finally {
    isLoadingSessions.value = false
  }
}

// 打开/关闭侧边栏
const toggleSidebar = async () => {
  // 关闭下拉菜单
  showSessionDropdown.value = false
  
  showSidebar.value = !showSidebar.value
  if (showSidebar.value) {
    // 每次打开时刷新列表
    await loadSessionList()
  }
}

// 切换到指定会话
const switchToSession = async (sessionId: number) => {
  // 关闭下拉菜单和侧边栏
  showSessionDropdown.value = false
  showSidebar.value = false
  
  if (currentSessionId.value === sessionId) {
    ElMessage.info('已经是当前会话')
    return
  }
  
  try {
    isLoadingHistory.value = true
    await loadSessionHistory(sessionId)
    
    const session = sessionList.value.find(s => s.sessionId === sessionId)
    ElMessage.success(`已切换到「${session?.sessionTitle || '会话'}」`)
  } catch (error) {
    ElMessage.error('切换会话失败')
  } finally {
    isLoadingHistory.value = false
  }
}

// 获取最近的会话列表（用于下拉菜单）
const getRecentSessions = () => {
  return sessionList.value.slice(0, 3)
}

// 获取当前会话的标题
const getCurrentSessionTitle = () => {
  if (!currentSessionId.value) return '新对话'
  const session = sessionList.value.find(s => s.sessionId === currentSessionId.value)
  return session ? session.sessionTitle : `会话 #${currentSessionId.value}`
}

// 点击外部关闭下拉菜单
onMounted(() => {
  // 恢复上次会话
  restoreSession()
  
  // 预加载会话列表（用于下拉菜单）
  loadSessionList()
  
  // 监听点击外部关闭下拉菜单
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (!target.closest('.session-selector')) {
      showSessionDropdown.value = false
    }
  })
})
const handleDeleteSession = async (sessionId: number) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个会话吗？删除后无法恢复。',
      '删除会话',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
        customClass: 'chat-confirm-box'
      }
    )
    
    await deleteSession(sessionId)
    ElMessage.success('删除成功')
    
    // 刷新列表
    await loadSessionList()
    
    // 如果删除的是当前会话，清空显示并提示
    if (currentSessionId.value === sessionId) {
      messages.value = []
      currentSessionId.value = undefined
      localStorage.removeItem(STORAGE_KEY_SESSION_ID)
      ElMessage.info('当前会话已删除，已为您开启新对话')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除会话失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 新建对话
const createNewChat = () => {
  if (messages.value.length > 0) {
    ElMessageBox.confirm(
      currentSessionId.value 
        ? `当前对话 #${currentSessionId.value} 已自动保存，\n可随时在左侧历史中查看。`
        : '当前对话将被保存，您可以随时查看历史记录。',
      '开启新对话？',
      {
        confirmButtonText: '开启',
        cancelButtonText: '取消',
        type: 'info',
        customClass: 'chat-confirm-box'
      }
    ).then(() => {
      startNewChat()
    }).catch(() => {
      // 用户取消
    })
  } else {
    startNewChat()
  }
}

// 开始新对话
const startNewChat = () => {
  const oldSessionId = currentSessionId.value
  messages.value = []
  currentSessionId.value = undefined
  localStorage.removeItem(STORAGE_KEY_SESSION_ID)
  
  if (oldSessionId) {
    ElMessage.success(`已开启新对话（会话 #${oldSessionId} 已保存）`)
    // 刷新会话列表，让新会话出现在列表中
    loadSessionList()
  } else {
    ElMessage.success('已开启新对话')
  }
}

// 格式化时间显示
const formatSessionTime = (timeStr: string) => {
  const time = new Date(timeStr)
  const now = new Date()
  const diff = now.getTime() - time.getTime()
  
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  
  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < 2 * day) {
    return '昨天'
  } else if (diff < 7 * day) {
    return `${Math.floor(diff / day)}天前`
  } else {
    return time.toLocaleDateString()
  }
}

// 发送消息（支持会话持久化）
const handleSend = async () => {
  if (!inputMessage.value.trim() || isLoading.value) {
    return
  }

  const userMessage = inputMessage.value.trim()
  
  // 添加用户消息
  const userMsg: ChatMessage = {
    id: Date.now().toString(),
    type: 'user',
    content: userMessage,
    timestamp: Date.now()
  }
  messages.value.push(userMsg)
  
  // 清空输入框
  inputMessage.value = ''
  
  // 滚动到底部
  scrollToBottom()
  
  // 调用API
  isLoading.value = true
  
  try {
    const requestData: ChatMessageDTO = {
      message: userMessage,
      sessionId: currentSessionId.value,  // 携带当前会话ID（如果有）
      onlyPublic: onlyPublic.value
    }
    
    const response = await recommendProjects(requestData)
    
    if (response.data?.success) {
      // 保存会话ID（第一次发送消息时后端会返回新的会话ID）
      if (response.data.sessionId) {
        const isNewSession = !currentSessionId.value
        if (isNewSession) {
          currentSessionId.value = response.data.sessionId
          // 保存到 localStorage
          localStorage.setItem(STORAGE_KEY_SESSION_ID, currentSessionId.value.toString())
          console.log('新会话已创建，会话ID:', currentSessionId.value)
          // 刷新会话列表
          loadSessionList()
        }
      }
      
      // 添加AI回复
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: response.data.aiMessage || '推荐完成！',
        timestamp: Date.now(),
        recommendations: response.data.recommendations
      }
      messages.value.push(aiMsg)
    } else {
      ElMessage.error(response.data?.errorMessage || 'AI服务异常')
      
      // 添加错误消息
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: '抱歉，推荐服务出现了问题，请稍后重试。',
        timestamp: Date.now()
      }
      messages.value.push(errorMsg)
    }
  } catch (error) {
    console.error('AI推荐失败', error)
    ElMessage.error('AI服务暂时不可用，请稍后重试')
    
    // 添加错误消息
    const errorMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: 'ai',
      content: '抱歉，网络连接出现问题，请检查网络后重试。',
      timestamp: Date.now()
    }
    messages.value.push(errorMsg)
  } finally {
    isLoading.value = false
    scrollToBottom()
  }
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

// 获取匹配度标签类型
const getMatchScoreType = (score: number) => {
  if (score >= 90) return 'success'
  if (score >= 70) return 'primary'
  if (score >= 50) return 'warning'
  return 'info'
}

// 获取难度文本
const getDifficultyText = (level: number) => {
  const difficultyMap: Record<number, string> = {
    1: '入门',
    2: '进阶',
    3: '专业',
    4: '挑战'
  }
  return difficultyMap[level] || '未知'
}

// 获取项目类型文本
const getProjectTypeText = (type: string) => {
  const typeMap: Record<string, string> = {
    'academic': '学术',
    'competition': '竞赛',
    'practice': '实践',
    'graduation': '毕设',
    'course': '课程'
  }
  return typeMap[type] || type
}

// 查看项目详情
const viewProjectDetail = (projectId: number) => {
  closeChat()
  router.push(`/hit/project/detail/${projectId}`)
}
</script>

<style scoped lang="scss">
.floating-chat-bot {
  position: fixed;
  top: 120px;
  left: 120px;
  z-index: 9999;

  // 放大时的遮罩层
  .chat-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 9998;
    backdrop-filter: blur(4px);
  }

  // 打招呼气泡
  .greeting-bubble {
    position: absolute;
    left: 90px;
    top: 50%;
    transform: translateY(-50%);
    background: linear-gradient(135deg, #fff 0%, #f8f9fa 100%);
    border: 2px solid #667eea;
    border-radius: 16px;
    padding: 12px 36px 12px 16px;
    box-shadow: 0 4px 20px rgba(102, 126, 234, 0.3);
    min-width: 280px;
    max-width: 320px;
    animation: float 3s ease-in-out infinite;
    z-index: 10000;

    .greeting-text {
      font-size: 14px;
      color: #303133;
      line-height: 1.6;
      font-weight: 500;
    }

    .bubble-arrow {
      position: absolute;
      left: -10px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 10px solid transparent;
      border-bottom: 10px solid transparent;
      border-right: 10px solid #667eea;

      &::after {
        content: '';
        position: absolute;
        left: 2px;
        top: -8px;
        width: 0;
        height: 0;
        border-top: 8px solid transparent;
        border-bottom: 8px solid transparent;
        border-right: 8px solid #fff;
      }
    }

    .close-greeting {
      position: absolute;
      top: 8px;
      right: 8px;
      cursor: pointer;
      color: #909399;
      transition: all 0.3s;

      &:hover {
        color: #f56c6c;
        transform: rotate(90deg);
      }
    }
  }

  // 触发按钮
  .chat-trigger {
    width: 70px;
    height: 70px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    box-shadow: 0 6px 30px rgba(102, 126, 234, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.3s ease;
    position: relative;
    z-index: 10001;

    // 机器人天线
    &::before {
      content: '';
      position: absolute;
      top: -12px;
      left: 50%;
      transform: translateX(-50%);
      width: 3px;
      height: 10px;
      background: #667eea;
      border-radius: 2px;
    }

    &::after {
      content: '';
      position: absolute;
      top: -18px;
      left: 50%;
      transform: translateX(-50%);
      width: 8px;
      height: 8px;
      background: #f56c6c;
      border-radius: 50%;
      animation: blink 2s infinite;
    }

    .robot-face {
      font-size: 36px;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
    }

    &:hover {
      transform: scale(1.1) rotate(5deg);
      box-shadow: 0 8px 35px rgba(102, 126, 234, 0.7);
    }

    &.pulse {
      animation: pulse 2s infinite;
    }
  }

  // 聊天窗口
  .chat-window {
    width: 500px;
    height: 500px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
    border-radius: 16px;
    overflow: hidden;
    position: absolute;
    top: 0;
    left: 0;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 9999;

    // 展开侧边栏时增加宽度
    &.with-sidebar {
      width: 720px;
    }

    // 放大状态
    &.maximized {
      position: fixed !important;
      top: 60px !important;
      left: 50% !important;
      transform: translateX(-50%);
      width: 90vw;
      max-width: 1200px;
      height: calc(100vh - 120px);
      z-index: 10000;
      border-radius: 12px;
      box-shadow: 0 12px 48px rgba(0, 0, 0, 0.25);

      &.with-sidebar {
        width: 90vw;
      }
    }

    .chat-card {
      height: 100%;
      display: flex;
      flex-direction: column;

      :deep(.el-card__header) {
        padding: 12px 16px;
        background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
        color: white;
      }

      :deep(.el-card__body) {
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 0;
        overflow: hidden;
      }
    }
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
      min-width: 0;

      .sidebar-toggle {
        color: white !important;
        font-size: 18px;
        transition: all 0.2s;

        &:hover {
          background: rgba(255, 255, 255, 0.2);
          transform: scale(1.1);
        }

        &.active {
          background: rgba(255, 255, 255, 0.25);
          color: #67C23A !important;
        }
      }

      .session-selector {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        background: rgba(255, 255, 255, 0.15);
        border-radius: 16px;
        cursor: pointer;
        transition: all 0.2s;
        max-width: 200px;

        &:hover {
          background: rgba(255, 255, 255, 0.25);
        }

        .selector-text {
          color: white;
          font-size: 14px;
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .selector-arrow {
          color: white;
          font-size: 12px;
          transition: transform 0.2s;

          &.rotate {
            transform: rotate(180deg);
          }
        }

        .session-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          min-width: 250px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
          z-index: 10002;
          padding: 8px 0;

          .dropdown-current {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            color: #303133;
            font-weight: 500;
            font-size: 14px;
          }

          .dropdown-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 16px;
            cursor: pointer;
            transition: background 0.2s;
            font-size: 14px;
            color: #606266;

            &:hover {
              background: #f5f7fa;
            }

            span:first-child {
              flex: 1;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .item-time {
              font-size: 12px;
              color: #909399;
              margin-left: 12px;
            }
          }

          .dropdown-footer {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            color: #409EFF;
            font-size: 14px;
            cursor: pointer;
            transition: background 0.2s;

            &:hover {
              background: #f5f7fa;
            }
          }

          .dropdown-empty {
            padding: 8px 16px;
            color: #909399;
            font-size: 13px;
            text-align: center;
          }
        }
      }
    }

    .header-actions {
      display: flex;
      gap: 4px;

      :deep(.el-button) {
        color: white !important;
        
        &:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      }
    }
  }

  // 聊天主体区域
  .chat-body {
    display: flex;
    height: 100%;
    overflow: hidden;
  }

  // 左侧边栏样式
  .chat-sidebar {
    width: 220px;
    border-right: 1px solid #e8eaec;
    background: #f8f9fa;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      border-bottom: 1px solid #e8eaec;
      background: white;
      font-weight: 500;
      font-size: 14px;
      color: #303133;

      :deep(.el-button) {
        color: #909399;
        
        &:hover {
          color: #606266;
          background: #f5f7fa;
        }
      }
    }

    .loading-sessions {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      color: #909399;
      gap: 12px;

      .el-icon {
        font-size: 28px;
      }

      span {
        font-size: 13px;
      }
    }

    .session-list {
      flex: 1;
      overflow-y: auto;
      padding: 4px 0;

      &::-webkit-scrollbar {
        width: 4px;
      }

      &::-webkit-scrollbar-thumb {
        background: #dcdfe6;
        border-radius: 2px;

        &:hover {
          background: #c0c4cc;
        }
      }

      .session-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        margin: 2px 8px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s;

        &:hover {
          background: white;
        }

        &.active {
          background: #ecf5ff;
          box-shadow: 0 2px 4px rgba(64, 158, 255, 0.1);

          .session-title span {
            color: #409EFF;
            font-weight: 500;
          }
        }

        .session-info {
          flex: 1;
          min-width: 0;

          .session-title {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 13px;
            color: #303133;
            margin-bottom: 4px;

            span {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }

          .session-time {
            font-size: 11px;
            color: #909399;
          }
        }

        .session-actions {
          opacity: 0;
          transition: opacity 0.2s;
        }

        &:hover .session-actions {
          opacity: 1;
        }
      }
    }
  }

  // 侧边栏滑入动画
  .slide-sidebar-enter-active,
  .slide-sidebar-leave-active {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .slide-sidebar-enter-from {
    transform: translateX(-100%);
    opacity: 0;
  }

  .slide-sidebar-leave-to {
    transform: translateX(-100%);
    opacity: 0;
  }

  // 加载历史记录提示
  .loading-history {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px;
    color: #909399;
    gap: 12px;
    
    .el-icon {
      font-size: 32px;
    }
    
    span {
      font-size: 14px;
    }
  }

  .chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    background: linear-gradient(to bottom, #f0f4f8 0%, #ffffff 100%);

    &::-webkit-scrollbar {
      width: 4px;
    }

    &::-webkit-scrollbar-thumb {
      background: #dcdfe6;
      border-radius: 2px;
    }

    .welcome-message {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;

      .welcome-content {
        text-align: center;

        .welcome-text {
          font-size: 16px;
          font-weight: 600;
          color: #303133;
          margin: 12px 0 8px;
        }

        .welcome-desc {
          font-size: 13px;
          color: #909399;
          margin-bottom: 20px;
          line-height: 1.6;
        }

        .quick-questions {
          width: 100%;
          
          .tips-title {
            font-size: 13px;
            font-weight: 500;
            color: #606266;
            margin-bottom: 12px;
            text-align: left;
          }

          .question-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            width: 100%;

            .question-item {
              display: flex;
              align-items: center;
              gap: 8px;
              padding: 10px 14px;
              background: linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%);
              border: 1px solid #e4e7ed;
              border-radius: 8px;
              cursor: pointer;
              transition: all 0.2s;
              font-size: 13px;
              color: #606266;

              &:hover {
                background: linear-gradient(135deg, #ecf5ff 0%, #ffffff 100%);
                border-color: #409EFF;
                color: #409EFF;
                transform: translateY(-2px);
                box-shadow: 0 2px 8px rgba(64, 158, 255, 0.15);
              }

              .question-icon {
                font-size: 18px;
                flex-shrink: 0;
              }

              .question-text {
                flex: 1;
                text-align: left;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
              }
            }
          }
        }

        // 废弃的旧样式（保留以防兼容性）
        .welcome-tips {
          .tips-title {
            font-size: 12px;
            color: #606266;
            margin-bottom: 8px;
          }

          .tip-tag {
            cursor: pointer;
            margin: 4px;
            transition: all 0.3s;
            font-size: 12px;

            &:hover {
              transform: translateY(-2px);
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
            }
          }
        }
      }
    }

    .message-item {
      display: flex;
      margin-bottom: 16px;
      animation: fadeIn 0.3s ease-in;

      &.user {
        flex-direction: row-reverse;

        .message-content {
          margin-right: 8px;
          align-items: flex-end;

          .message-text {
            background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
            color: white;
            border-radius: 12px 12px 2px 12px;
          }
        }
      }

      &.ai {
        .message-content {
          margin-left: 8px;

          .message-text {
            background: white;
            border: 1px solid #e4e7ed;
            border-radius: 12px 12px 12px 2px;
          }
        }
      }

      .message-avatar {
        flex-shrink: 0;
      }

      .message-content {
        display: flex;
        flex-direction: column;
        max-width: 75%;

        .message-text {
          padding: 10px 12px;
          font-size: 13px;
          line-height: 1.5;
          word-wrap: break-word;
          white-space: pre-wrap;
        }

        .message-time {
          margin-top: 4px;
          font-size: 11px;
          color: #c0c4cc;
        }

        .recommendations {
          margin-top: 12px;
          width: 100%;
          max-width: 100%;

          :deep(.el-divider) {
            margin: 12px 0;
          }

           .project-list {
             display: flex;
             flex-direction: column;
             gap: 12px;
             max-height: 400px;
             overflow-y: auto;

            &::-webkit-scrollbar {
              width: 4px;
            }

            &::-webkit-scrollbar-thumb {
              background: #dcdfe6;
              border-radius: 2px;
            }

             .project-card {
               cursor: pointer;
               transition: all 0.3s;
               min-height: 180px;

               :deep(.el-card__body) {
                 padding: 14px;
                 display: flex;
                 flex-direction: column;
               }

               &:hover {
                 transform: translateX(4px);
                 box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
               }

              .project-header {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 8px;
                gap: 8px;

                .project-title {
                  display: flex;
                  align-items: center;
                  gap: 6px;
                  font-size: 14px;
                  font-weight: 600;
                  color: #303133;
                  flex: 1;
                  min-width: 0;

                  .title-ellipsis {
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                  }
                }
              }

               .project-description {
                 font-size: 12px;
                 color: #606266;
                 line-height: 1.6;
                 margin-bottom: 8px;
                 display: -webkit-box;
                 -webkit-line-clamp: 3;
                 line-clamp: 3;
                 -webkit-box-orient: vertical;
                 overflow: hidden;
               }

               .project-reason {
                 display: flex;
                 align-items: flex-start;
                 gap: 6px;
                 font-size: 12px;
                 color: #67C23A;
                 margin-bottom: 10px;
                 padding: 8px;
                 background: #f0f9ff;
                 border-radius: 6px;
                 flex: 1;

                 span {
                   flex: 1;
                   line-height: 1.5;
                 }
               }

              .project-meta {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
              }
            }
          }
        }
      }
    }

    .typing-indicator {
      display: flex;
      gap: 4px;
      padding: 12px;
      background: white;
      border-radius: 12px;
      border: 1px solid #e4e7ed;

      span {
        width: 6px;
        height: 6px;
        background: #409EFF;
        border-radius: 50%;
        animation: typing 1.4s infinite;

        &:nth-child(2) {
          animation-delay: 0.2s;
        }

        &:nth-child(3) {
          animation-delay: 0.4s;
        }
      }
    }
  }

  .chat-input {
    padding: 12px;
    background: white;
    border-top: 1px solid #e4e7ed;

    .input-wrapper {
      display: flex;
      align-items: center;
      gap: 12px;

      .send-button {
        flex-shrink: 0;
      }

      .chat-textarea {
        flex: 1;

        :deep(.el-textarea__inner) {
          border: 1px solid #dcdfe6;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 13px;
          resize: none;
          transition: border-color 0.3s;

          &:focus {
            border-color: #409EFF;
          }
        }
      }
    }
  }
}

// 动画效果
.bounce-enter-active {
  animation: bounce-in 0.5s;
}

.bounce-leave-active {
  animation: bounce-in 0.3s reverse;
}

.fade-slide-enter-active {
  animation: fade-slide-in 0.5s ease-out 0.3s both;
}

.fade-slide-leave-active {
  animation: fade-slide-in 0.3s ease-in reverse;
}

.slide-up-enter-active {
  animation: slide-up 0.3s ease-out;
}

.slide-up-leave-active {
  animation: slide-up 0.25s ease-in reverse;
}

@keyframes bounce-in {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(30px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 6px 30px rgba(102, 126, 234, 0.5);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 8px 40px rgba(102, 126, 234, 0.8);
    transform: scale(1.05);
  }
}

@keyframes blink {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

@keyframes float {
  0%, 100% {
    transform: translateY(-50%);
  }
  50% {
    transform: translateY(calc(-50% - 5px));
  }
}

@keyframes fade-slide-in {
  from {
    opacity: 0;
    transform: translateY(-50%) translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(-50%) translateX(0);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-8px);
  }
}
</style>


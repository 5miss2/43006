import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

// 生成唯一ID
export const generateId = () => {
  return uuidv4();
};

// 生成短ID（用于问题ID）
export const generateShortId = () => {
  return 'q_' + Math.random().toString(36).substr(2, 9);
};

// 格式化日期
export const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  if (!date) return '';
  return dayjs(date).format(format);
};

// 格式化时间（毫秒转分钟/秒）
export const formatDuration = (ms) => {
  if (!ms) return '0秒';
  
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes > 0) {
    return `${minutes}分${remainingSeconds}秒`;
  }
  return `${remainingSeconds}秒`;
};

// 截断文本
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// 获取问题类型标签
export const getQuestionTypeLabel = (type) => {
  const labels = {
    single: '单选题',
    multiple: '多选题',
    text: '填空题',
    rating: '评分题',
    date: '日期题'
  };
  return labels[type] || type;
};

// 获取问卷状态标签
export const getSurveyStatusLabel = (status) => {
  const labels = {
    draft: '草稿',
    published: '已发布',
    closed: '已关闭'
  };
  return labels[status] || status;
};

// 获取问卷状态颜色
export const getSurveyStatusColor = (status) => {
  const colors = {
    draft: 'default',
    published: 'success',
    closed: 'error'
  };
  return colors[status] || 'default';
};

// 复制到剪贴板
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('复制失败:', error);
    return false;
  }
};

// 下载文件
export const downloadFile = (content, filename, type = 'application/json') => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// 导出JSON数据
export const exportToJson = (data, filename) => {
  const jsonString = JSON.stringify(data, null, 2);
  downloadFile(jsonString, `${filename}.json`, 'application/json');
};

// 防抖函数
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// 节流函数
export const throttle = (func, limit) => {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// 深度克隆
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
  return obj;
};

// 获取设备ID（用于防止重复填写）
export const getDeviceId = () => {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = generateId();
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

/**
 * 心忆配对 - H5首页逻辑
 */

let _audioManager = null;
let _achievementManager = null;

document.addEventListener('DOMContentLoaded', function() {
  _audioManager = new AudioManager();
  _achievementManager = new AchievementManager();
  checkSaveData();
  loadBestRecords();
  loadStreak();
  createFloatingHearts();
  loadWelcomeMessage();
  loadDailyQuote();
  
  // 检查是否刚通关
  checkWinCelebration();
});

// 检查是否刚通关，触发宠物庆祝
function checkWinCelebration() {
  const hasWon = localStorage.getItem('just_won');
  if (hasWon === 'true') {
    localStorage.removeItem('just_won');
    setTimeout(() => {
      petCelebrate();
    }, 500);
  }
}

// 显示个性化欢迎语
function loadWelcomeMessage() {
  const nickname = localStorage.getItem('player_nickname');
  
  // 如果没有昵称，显示输入弹窗
  if (!nickname) {
    showNicknameModal();
  } else {
    updateWelcomeMessage(nickname);
  }
}

// 显示昵称输入弹窗
function showNicknameModal() {
  const modal = document.createElement('div');
  modal.className = 'nickname-modal-overlay';
  modal.innerHTML = `
    <div class="nickname-modal">
      <div class="modal-icon">💕</div>
      <h3 class="modal-title">欢迎来到心忆配对！</h3>
      <p class="modal-desc">请输入你的昵称（可选）</p>
      <input type="text" class="nickname-input" id="nickname-input" placeholder="输入昵称..." maxlength="10">
      <div class="modal-buttons">
        <button class="btn btn-secondary" onclick="skipNickname()">跳过</button>
        <button class="btn btn-primary" onclick="saveNickname()">确定</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // 添加显示动画
  setTimeout(() => {
    modal.classList.add('show');
  }, 100);
}

// 保存昵称
function saveNickname() {
  const input = document.getElementById('nickname-input');
  const nickname = input.value.trim();
  
  if (nickname) {
    localStorage.setItem('player_nickname', nickname);
    updateWelcomeMessage(nickname);
  }
  
  closeNicknameModal();
}

// 跳过昵称输入
function skipNickname() {
  localStorage.setItem('player_nickname', '');
  updateWelcomeMessage('');
  closeNicknameModal();
}

// 关闭弹窗
function closeNicknameModal() {
  const modal = document.querySelector('.nickname-modal-overlay');
  if (modal) {
    modal.classList.remove('show');
    setTimeout(() => {
      modal.remove();
    }, 300);
  }
}

// 更新欢迎语
function updateWelcomeMessage(nickname) {
  const welcomeEl = document.getElementById('welcome-message');
  if (!welcomeEl) return;
  
  const name = nickname || '亲爱的玩家';
  const greeting = getTimeGreeting();
  
  welcomeEl.textContent = `${greeting}，${name} 💕`;
}

// 根据时间获取问候语
function getTimeGreeting() {
  const hour = new Date().getHours();
  
  if (hour >= 5 && hour < 12) {
    return '早上好';
  } else if (hour >= 12 && hour < 18) {
    return '下午好';
  } else if (hour >= 18 && hour < 22) {
    return '晚上好';
  } else {
    return '夜深了';
  }
}

function createFloatingHearts() {
  const container = document.getElementById('floating-hearts-container');
  if (!container) return;

  const hearts = ['❤️', '💕', '💖', '💗', '💓', '💘', '💝'];
  const heartCount = 7; // 5-10个爱心粒子

  for (let i = 0; i < heartCount; i++) {
    const heart = document.createElement('div');
    heart.className = 'floating-heart-bg';
    heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
    
    // 随机位置
    heart.style.left = Math.random() * 100 + '%';
    // 随机动画延迟
    heart.style.animationDelay = Math.random() * 8 + 's';
    // 随机动画时长
    heart.style.animationDuration = (Math.random() * 4 + 6) + 's';
    // 随机大小
    heart.style.fontSize = (Math.random() * 15 + 15) + 'px';
    // 随机透明度
    heart.style.opacity = Math.random() * 0.2 + 0.1;
    
    container.appendChild(heart);
  }
}

function checkSaveData() {
  const difficulties = ['easy', 'normal', 'hard'];

  difficulties.forEach(difficulty => {
    const game = new MemoryGame(difficulty);
    const hasProgress = game.hasSaveData();

    const badge = document.getElementById(`${difficulty}-progress`);
    if (badge) {
      badge.style.display = hasProgress ? 'block' : 'none';
    }
  });
}

function loadBestRecords() {
  const stats = _achievementManager.getStats();
  const difficulties = ['easy', 'normal', 'hard', 'timed'];

  difficulties.forEach(difficulty => {
    const bestFlips = stats.bestFlips[difficulty];
    const bestTime = stats.bestTimes[difficulty];
    const recordDiv = document.getElementById(`${difficulty}-record`);

    if (!recordDiv) return;

    if (difficulty === 'timed') {
      // 计时模式显示最佳时间
      if (bestTime !== null) {
        const timeStr = formatTime(bestTime);
        document.getElementById(`${difficulty}-best-time`).textContent = timeStr;
        recordDiv.style.display = 'flex';
      }
    } else {
      // 其他模式显示最佳翻牌次数
      if (bestFlips !== null) {
        document.getElementById(`${difficulty}-best-flips`).textContent = bestFlips;
        recordDiv.style.display = 'flex';
      }
    }
  });
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function loadStreak() {
  const streak = _achievementManager.getStreak();
  const streakCountEl = document.getElementById('streak-count');
  const streakDisplayEl = document.getElementById('streak-display');
  
  if (streakCountEl) {
    streakCountEl.textContent = streak;
  }
  
  // 始终显示连胜区域
  if (streakDisplayEl) {
    streakDisplayEl.style.display = 'inline-flex';
  }
}

function selectDifficulty(difficulty) {
  if (_audioManager) {
    _audioManager.playClick();
  }
  window.location.href = `game.html?difficulty=${difficulty}`;
}

function showToast(message, duration = 2000) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, duration);
}

// 每日治愈心语
const dailyQuotes = [
  "今天也要好好爱自己 💕",
  "你做得已经很棒了 ✨",
  "每一小步都是进步 🌱",
  "休息一下，继续加油 ☕",
  "你的努力值得被看见 🌟",
  "温柔对待自己，也温柔对待世界 🌈",
  "今天会有好事发生 🍀",
  "你已经比昨天更好了 🌼",
  "放轻松，慢慢来 🦋",
  "你的存在本身就是一种美好 🌸",
  "你比自己想象的更强大 💪",
  "慢慢来，你不需要一次做完所有事 🌙",
  "一杯热茶，一首喜欢的歌，今天也很好 🍵",
  "黑夜再长，黎明终会到来 🌅",
  "不完美也没关系，你已经很好了 💝",
  "哪怕只前进一小步，也值得庆祝 🎉",
  "今天辛苦了，好好休息吧 🌙",
  "保持好奇，生活处处是惊喜 🎁",
  "你从来不是一个人 🤝",
  "像树一样安静生长，终会枝繁叶茂 🌳",
  "每一步都算数，继续加油 💪",
  "给自己一个微笑吧 😊",
  "今天的天空很美，你也一样 🌤️",
  "相信自己，你可以的 ⭐",
  "生活很甜，你也很甜 🍬",
  "今天的你，比昨天更勇敢 🦁",
  "偶尔停下来，也是一种智慧 🧘",
  "爱自己，是终身浪漫的开始 💐",
  "今天也要元气满满呀！💫",
  "你的笑容，是最好的礼物 🎁",
  "每个平凡的日子，都值得被珍惜 🌸",
  "深呼吸，一切都会好起来的 🌬️",
  "小小的进步，也值得骄傲 🏆",
  "你值得所有的美好 🌺",
  "愿今天的你，被温柔以待 💕",
  "用心感受，每一天的小确幸 🎈",
  "做自己的太阳，无需凭借谁的光 ☀️",
  "今天也要加油鸭！🦆",
  "生活明朗，万物可爱 🌻",
  "别忘了对自己说声谢谢 🙏"
];

let currentQuote = '';

function loadDailyQuote() {
  const today = new Date().toDateString();
  const savedDate = localStorage.getItem('quote_date');
  const savedQuote = localStorage.getItem('quote_content');
  
  if (savedDate === today && savedQuote) {
    currentQuote = savedQuote;
    displayQuote(currentQuote);
    checkCurrentFavorite();
  } else {
    const quote = getDailyQuote(today);
    currentQuote = quote;
    localStorage.setItem('quote_date', today);
    localStorage.setItem('quote_content', quote);
    displayQuote(quote);
    checkCurrentFavorite();
  }
}

function getDailyQuote(dateStr) {
  const hash = dateStr.split('').reduce((acc, char) => {
    return acc + char.charCodeAt(0);
  }, 0);
  return dailyQuotes[hash % dailyQuotes.length];
}

function displayQuote(quote) {
  const quoteContent = document.getElementById('quote-content');
  if (quoteContent) {
    quoteContent.textContent = quote;
  }
}

function refreshQuote() {
  const quoteContent = document.getElementById('quote-content');
  
  // 淡出
  quoteContent.classList.add('fade-out');
  
  setTimeout(() => {
    // 随机选择不同的语录
    let newQuote;
    do {
      newQuote = dailyQuotes[Math.floor(Math.random() * dailyQuotes.length)];
    } while (newQuote === currentQuote && dailyQuotes.length > 1);
    
    currentQuote = newQuote;
    quoteContent.textContent = currentQuote;
    
    // 淡入
    quoteContent.classList.remove('fade-out');
    
    // 更新收藏按钮状态
    checkCurrentFavorite();
  }, 300);
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

async function shareQuote() {
  const shareText = `【心忆配对】今日治愈语录：${currentQuote}`;
  
  if (navigator.share) {
    try {
      await navigator.share({
        title: '心忆配对',
        text: shareText,
        url: window.location.href
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        copyToClipboard(shareText);
      }
    }
  } else {
    copyToClipboard(shareText);
  }
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('已复制到剪贴板 📋');
  }).catch(() => {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast('已复制到剪贴板 📋');
    } catch (err) {
      showToast('复制失败，请手动复制', 3000);
    }
    document.body.removeChild(textarea);
  });
}

// 收藏功能
function toggleFavorite() {
  const favorites = JSON.parse(localStorage.getItem('quote_favorites') || '[]');
  const index = favorites.indexOf(currentQuote);
  
  if (index > -1) {
    favorites.splice(index, 1);
    updateFavoriteButton(false);
    showToast('已取消收藏');
  } else {
    favorites.push(currentQuote);
    updateFavoriteButton(true);
    showToast('已添加到收藏 💝');
  }
  
  localStorage.setItem('quote_favorites', JSON.stringify(favorites));
  updateFavoritesCount();
}

function updateFavoriteButton(isFavorited) {
  const btn = document.getElementById('favorite-btn');
  if (btn) {
    btn.textContent = isFavorited ? '❤️' : '🤍';
  }
}

function updateFavoritesCount() {
  const favorites = JSON.parse(localStorage.getItem('quote_favorites') || '[]');
  const countEl = document.getElementById('favorites-count');
  if (countEl) {
    countEl.textContent = favorites.length;
  }
}

function showFavorites() {
  const modal = document.getElementById('favorites-modal');
  const list = document.getElementById('favorites-list');
  const favorites = JSON.parse(localStorage.getItem('quote_favorites') || '[]');
  
  if (favorites.length === 0) {
    list.innerHTML = `
      <div class="empty-favorites">
        <div class="empty-favorites-icon">💝</div>
        <div class="empty-favorites-text">还没有收藏任何心语</div>
      </div>
    `;
  } else {
    list.innerHTML = favorites.map((quote, index) => `
      <div class="favorite-item">
        <div class="favorite-text">${quote}</div>
        <button class="favorite-delete" onclick="deleteFavorite(${index})">🗑️</button>
      </div>
    `).join('');
  }
  
  modal.classList.add('show');
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

function closeFavorites() {
  const modal = document.getElementById('favorites-modal');
  modal.classList.remove('show');
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

function deleteFavorite(index) {
  const favorites = JSON.parse(localStorage.getItem('quote_favorites') || '[]');
  favorites.splice(index, 1);
  localStorage.setItem('quote_favorites', JSON.stringify(favorites));
  updateFavoritesCount();
  showFavorites(); // 刷新列表
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

// 初始化时检查当前语录是否已收藏
function checkCurrentFavorite() {
  const favorites = JSON.parse(localStorage.getItem('quote_favorites') || '[]');
  updateFavoriteButton(favorites.includes(currentQuote));
  updateFavoritesCount();
}

// 点击弹窗外部关闭
document.addEventListener('click', function(e) {
  const modal = document.getElementById('favorites-modal');
  if (modal && e.target === modal) {
    closeFavorites();
  }
});

// 小宠物功能
// 猫咪叫声
const catSounds = [
  { text: '喵~', emoji: '🐱' },
  { text: '喵呜~', emoji: '🐱' },
  { text: '咕噜咕噜~', emoji: '🐱' },
  { text: '喵喵喵~', emoji: '🐱' },
  { text: '咪~', emoji: '🐱' },
  { text: '喵嗷~', emoji: '🐱' },
  { text: '喵~喵~', emoji: '🐱' },
  { text: '呼噜呼噜~', emoji: '🐱' },
  { text: '咪嗷~', emoji: '🐱' },
  { text: '喵呜喵~', emoji: '🐱' },
  { text: '小猫咪饿了~', emoji: '🐱' },
  { text: '要摸摸~', emoji: '🐱' },
  { text: '蹭蹭你~', emoji: '🐱' },
  { text: '喵星人驾到！', emoji: '🐱' },
  { text: '鱼干在哪里？', emoji: '🐱' }
];

// 狗狗叫声
const dogSounds = [
  { text: '汪汪~', emoji: '🐕' },
  { text: '汪汪汪！', emoji: '🐕' },
  { text: '汪！', emoji: '🐕' },
  { text: 'woof~', emoji: '🐕' },
  { text: '旺旺~', emoji: '🐕' },
  { text: '嗷呜~', emoji: '🐕' },
  { text: '汪呜~', emoji: '🐕' },
  { text: '汪汪！汪汪！', emoji: '🐕' },
  { text: 'woof woof~', emoji: '🐕' },
  { text: '呜~', emoji: '🐕' },
  { text: '要出去玩！', emoji: '🐕' },
  { text: '骨头骨头！', emoji: '🐕' },
  { text: '摇尾巴~', emoji: '🐕' },
  { text: '狗狗超开心！', emoji: '🐕' },
  { text: '主人主人！', emoji: '🐕' }
];

// 通用互动语
const commonPhrases = [
  '💕 喜欢你~',
  '💖 陪你玩~',
  '🌟 加油！',
  '✨ 好棒！',
  '🎮 一起玩！',
  '❤️ 爱你！',
  '😊 开心！'
];

let petClickCount = 0;

function petInteract() {
  const pet = document.getElementById('pet');
  const bubble = document.getElementById('pet-bubble');
  const isCat = pet.textContent === '🐱';
  
  // 清除现有动画类
  pet.classList.remove('pet-cute', 'pet-celebrate', 'pet-spin');
  
  // 点击次数达到5次时切换宠物
  petClickCount++;
  if (petClickCount >= 5) {
    petClickCount = 0;
    togglePetType();
    return;
  }
  
  // 随机选择撒娇动画
  const animations = isCat ? ['pet-cute'] : ['pet-cute', 'pet-spin'];
  const randomAnim = animations[Math.floor(Math.random() * animations.length)];
  pet.classList.add(randomAnim);
  
  // 根据宠物类型选择叫声
  let sound;
  const sounds = isCat ? catSounds : dogSounds;
  
  // 70%概率出专属叫声，30%概率出通用互动语
  if (Math.random() < 0.7) {
    sound = sounds[Math.floor(Math.random() * sounds.length)];
  } else {
    sound = { text: commonPhrases[Math.floor(Math.random() * commonPhrases.length)] };
  }
  
  bubble.textContent = sound.text;
  bubble.classList.add('show');
  
  // 3秒后隐藏气泡
  setTimeout(() => {
    bubble.classList.remove('show');
  }, 2500);
  
  if (_audioManager) {
    _audioManager.playClick();
  }
}

function togglePetType() {
  const pet = document.getElementById('pet');
  const currentEmoji = pet.textContent;
  
  if (currentEmoji === '🐱') {
    pet.textContent = '🐕';
  } else {
    pet.textContent = '🐱';
  }
  
  // 播放转圈动画
  pet.classList.add('pet-spin');
}

// 宠物庆祝（通关后调用）
function petCelebrate() {
  const pet = document.getElementById('pet');
  const bubble = document.getElementById('pet-bubble');
  
  // 清除现有动画
  pet.classList.remove('pet-cute', 'pet-spin');
  
  // 添加庆祝动画
  pet.classList.add('pet-celebrate');
  
  // 显示庆祝气泡
  const celebrateTexts = ['🎉 恭喜通关！', '🎊 太棒了！', '🌟 好厉害！', '🎈 一起庆祝！'];
  bubble.textContent = celebrateTexts[Math.floor(Math.random() * celebrateTexts.length)];
  bubble.classList.add('show');
  
  // 3秒后停止庆祝
  setTimeout(() => {
    pet.classList.remove('pet-celebrate');
    bubble.classList.remove('show');
  }, 3000);
}

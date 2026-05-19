/**
 * 心忆配对 - 成就系统管理器
 */

class AchievementManager {
  constructor() {
    this._storageKey = 'memory_match_achievements';
    this._statsKey = 'memory_match_stats';
    this._initData();
  }

  _initData() {
    try {
      const saved = localStorage.getItem(this._storageKey);
      if (!saved) {
        this._achievements = {
          firstWin: false,
          perfectWin: false,
          hardWin: false,
          streak3: false
        };
        this._streak = 0;
        this._save();
      } else {
        const data = JSON.parse(saved);
        this._achievements = data.achievements;
        this._streak = data.streak || 0; // 持久化保存连胜数
      }

      const statsSaved = localStorage.getItem(this._statsKey);
      if (!statsSaved) {
        this._stats = {
          totalGames: 0,
          totalWins: 0,
          easyWins: 0,
          normalWins: 0,
          hardWins: 0,
          timedWins: 0,
          perfectGames: 0,
          bestScores: {
            easy: 0,
            normal: 0,
            hard: 0
          },
          // 最佳记录：最少翻牌次数（越低越好）
          bestFlips: {
            easy: null,
            normal: null,
            hard: null,
            timed: null
          },
          // 最佳记录：最快通关时间（秒，越低越好）
          bestTimes: {
            easy: null,
            normal: null,
            hard: null,
            timed: null
          },
          // 最高连胜记录
          maxStreak: 0
        };
        this._saveStats();
      } else {
        const saved = JSON.parse(statsSaved);
        // 合并旧数据和新字段
        this._stats = {
          totalGames: saved.totalGames || 0,
          totalWins: saved.totalWins || 0,
          easyWins: saved.easyWins || 0,
          normalWins: saved.normalWins || 0,
          hardWins: saved.hardWins || 0,
          timedWins: saved.timedWins || 0,
          perfectGames: saved.perfectGames || 0,
          bestScores: saved.bestScores || { easy: 0, normal: 0, hard: 0 },
          bestFlips: saved.bestFlips || { easy: null, normal: null, hard: null, timed: null },
          bestTimes: saved.bestTimes || { easy: null, normal: null, hard: null, timed: null },
          maxStreak: saved.maxStreak || 0
        };
      }
    } catch (e) {
      console.warn('成就数据初始化失败', e);
    }
  }

  _save() {
    try {
      const data = {
        achievements: this._achievements,
        streak: this._streak
      };
      localStorage.setItem(this._storageKey, JSON.stringify(data));
    } catch (e) {
      console.warn('成就保存失败', e);
    }
  }

  _saveStats() {
    try {
      localStorage.setItem(this._statsKey, JSON.stringify(this._stats));
    } catch (e) {
      console.warn('统计数据保存失败', e);
    }
  }

  // 检测游戏结果并返回新获得的成就
  checkGameResult(difficulty, gameStatus, remainingFlips, totalPairs, elapsedTime) {
    const newAchievements = [];
    const config = window.GameConfig.difficulties[difficulty];
    const result = {
      newRecord: false,
      recordType: null // 'flips' | 'time' | 'both'
    };

    // 更新统计数据
    this._stats.totalGames++;
    if (gameStatus === 'won') {
      this._stats.totalWins++;
      this._streak++;

      if (difficulty === 'easy') this._stats.easyWins++;
      if (difficulty === 'normal') this._stats.normalWins++;
      if (difficulty === 'hard') this._stats.hardWins++;
      if (difficulty === 'timed') this._stats.timedWins++;

      // 检测完美通关（剩余次数 >= 总数的40%）
      const perfectThreshold = Math.floor(config.maxFlips * 0.4);
      if (remainingFlips >= perfectThreshold) {
        this._stats.perfectGames++;
      }

      // 更新最佳成绩（剩余翻牌数）
      if (remainingFlips > this._stats.bestScores[difficulty]) {
        this._stats.bestScores[difficulty] = remainingFlips;
      }

      // 计算使用的翻牌次数（对于非计时模式）
      const usedFlips = config.maxFlips - remainingFlips;
      
      // 更新最佳翻牌记录（越低越好）
      const currentBestFlips = this._stats.bestFlips[difficulty];
      if (currentBestFlips === null || usedFlips < currentBestFlips) {
        this._stats.bestFlips[difficulty] = usedFlips;
        result.newRecord = true;
        result.recordType = 'flips';
      }

      // 更新最佳时间记录（越低越好）
      const currentBestTime = this._stats.bestTimes[difficulty];
      if (currentBestTime === null || elapsedTime < currentBestTime) {
        this._stats.bestTimes[difficulty] = elapsedTime;
        result.newRecord = true;
        if (result.recordType === 'flips') {
          result.recordType = 'both';
        } else {
          result.recordType = 'time';
        }
      }

      // 更新最高连胜记录
      if (this._streak > this._stats.maxStreak) {
        this._stats.maxStreak = this._streak;
      }
    } else {
      this._streak = 0;
    }

    this._saveStats();

    // 检测初次通关
    if (gameStatus === 'won' && !this._achievements.firstWin) {
      this._achievements.firstWin = true;
      newAchievements.push({
        id: 'firstWin',
        name: '初次通关',
        desc: '首次通关任意难度',
        icon: '🌟'
      });
    }

    // 检测完美通关
    if (gameStatus === 'won') {
      const perfectThreshold = Math.floor(config.maxFlips * 0.4);
      if (remainingFlips >= perfectThreshold && !this._achievements.perfectWin) {
        this._achievements.perfectWin = true;
        newAchievements.push({
          id: 'perfectWin',
          name: '完美通关',
          desc: '用最少的翻牌次数通关',
          icon: '💎'
        });
      }
    }

    // 检测记忆大师
    if (gameStatus === 'won' && difficulty === 'hard' && !this._achievements.hardWin) {
      this._achievements.hardWin = true;
      newAchievements.push({
        id: 'hardWin',
        name: '记忆大师',
        desc: '困难难度通关',
        icon: '🧠'
      });
    }

    // 检测连胜达人
    if (this._streak >= 3 && !this._achievements.streak3) {
      this._achievements.streak3 = true;
      newAchievements.push({
        id: 'streak3',
        name: '连胜达人',
        desc: '连续通关3次',
        icon: '🔥'
      });
    }

    this._save();

    return {
      achievements: newAchievements,
      newRecord: result.newRecord,
      recordType: result.recordType,
      streakMilestone: this._checkStreakMilestone(this._streak)
    };
  }

  // 检测连胜里程碑
  _checkStreakMilestone(streak) {
    const milestones = [
      { level: 3, message: '🔥 三连胜利！', emoji: '🔥' },
      { level: 5, message: '⭐ 五连不败！', emoji: '⭐' },
      { level: 10, message: '🏆 十连传奇！', emoji: '🏆' }
    ];
    
    for (const milestone of milestones) {
      if (streak === milestone.level) {
        return milestone;
      }
    }
    return null;
  }

  // 获取所有成就状态
  getAllAchievements() {
    return [
      {
        id: 'firstWin',
        name: '初次通关',
        desc: '首次通关任意难度',
        icon: '🌟',
        unlocked: this._achievements.firstWin
      },
      {
        id: 'perfectWin',
        name: '完美通关',
        desc: '用最少的翻牌次数通关',
        icon: '💎',
        unlocked: this._achievements.perfectWin
      },
      {
        id: 'hardWin',
        name: '记忆大师',
        desc: '困难难度通关',
        icon: '🧠',
        unlocked: this._achievements.hardWin
      },
      {
        id: 'streak3',
        name: '连胜达人',
        desc: '连续通关3次',
        icon: '🔥',
        unlocked: this._achievements.streak3
      }
    ];
  }

  // 获取统计数据
  getStats() {
    return { ...this._stats };
  }

  // 获取当前连胜数
  getStreak() {
    return this._streak;
  }

  // 重置所有成就（用于测试）
  reset() {
    this._achievements = {
      firstWin: false,
      perfectWin: false,
      hardWin: false,
      streak3: false
    };
    this._streak = 0;
    this._save();

    this._stats = {
      totalGames: 0,
      totalWins: 0,
      easyWins: 0,
      normalWins: 0,
      hardWins: 0,
      timedWins: 0,
      perfectGames: 0,
      bestScores: {
        easy: 0,
        normal: 0,
        hard: 0
      },
      bestFlips: {
        easy: null,
        normal: null,
        hard: null,
        timed: null
      },
      bestTimes: {
        easy: null,
        normal: null,
        hard: null,
        timed: null
      }
    };
    this._saveStats();
  }
}

window.AchievementManager = AchievementManager;

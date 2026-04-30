const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['single', 'multiple', 'text', 'rating', 'date']
  },
  value: mongoose.Schema.Types.Mixed,
  otherValue: String
});

const responseSchema = new mongoose.Schema({
  surveyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Survey',
    required: true
  },
  respondent: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    email: {
      type: String,
      lowercase: true
    },
    ipAddress: {
      type: String
    },
    deviceId: {
      type: String
    },
    userAgent: {
      type: String
    }
  },
  answers: [answerSchema],
  metadata: {
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date
    },
    completionTime: {
      type: Number
    },
    source: {
      type: String,
      default: 'web'
    }
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 创建复合索引以防止重复填写
responseSchema.index({ surveyId: 1, 'respondent.ipAddress': 1, 'respondent.deviceId': 1 }, { 
  unique: true,
  partialFilterExpression: { 'respondent.ipAddress': { $exists: true }, 'respondent.deviceId': { $exists: true } }
});

responseSchema.index({ surveyId: 1, 'respondent.userId': 1 }, { 
  unique: true,
  partialFilterExpression: { 'respondent.userId': { $exists: true } }
});

responseSchema.index({ surveyId: 1, 'respondent.email': 1 }, { 
  unique: true,
  partialFilterExpression: { 'respondent.email': { $exists: true } }
});

// 保存前计算完成时间
responseSchema.pre('save', function(next) {
  if (this.metadata.completedAt && this.metadata.startedAt) {
    this.metadata.completionTime = this.metadata.completedAt.getTime() - this.metadata.startedAt.getTime();
  }
  next();
});

module.exports = mongoose.model('Response', responseSchema);

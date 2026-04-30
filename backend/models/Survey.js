const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['single', 'multiple', 'text', 'rating', 'date']
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  required: {
    type: Boolean,
    default: false
  },
  options: [{
    id: String,
    text: String,
    value: String
  }],
  logic: [{
    condition: {
      optionId: String,
      value: mongoose.Schema.Types.Mixed
    },
    action: {
      type: String,
      enum: ['skip', 'show'],
      targetQuestionId: String
    }
  }],
  settings: {
    min: Number,
    max: Number,
    allowOther: Boolean,
    placeholder: String
  }
});

const surveySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [questionSchema],
  settings: {
    anonymous: {
      type: Boolean,
      default: false
    },
    allowMultipleResponses: {
      type: Boolean,
      default: false
    },
    requireLogin: {
      type: Boolean,
      default: false
    },
    expirationDate: {
      type: Date
    },
    maxResponses: {
      type: Number
    },
    collectEmail: {
      type: Boolean,
      default: false
    },
    customRedirectUrl: {
      type: String
    }
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'closed'],
    default: 'draft'
  },
  theme: {
    primaryColor: {
      type: String,
      default: '#3b82f6'
    },
    backgroundColor: {
      type: String,
      default: '#ffffff'
    },
    font: {
      type: String,
      default: 'system-ui'
    }
  },
  stats: {
    totalResponses: {
      type: Number,
      default: 0
    },
    lastResponseAt: {
      type: Date
    },
    averageCompletionTime: {
      type: Number
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  publishedAt: {
    type: Date
  }
});

// 更新时间中间件
surveySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// 发布问卷时设置发布时间
surveySchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'published') {
    this.publishedAt = Date.now();
  }
  next();
});

module.exports = mongoose.model('Survey', surveySchema);

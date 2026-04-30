# 问卷调查系统

一个功能完整的在线问卷调查系统，支持创建问卷、设置问题类型、逻辑跳转、匿名回答、统计分析和数据导出。

## 功能特性

### 📝 问卷创建与编辑
- 支持多种问题类型：单选题、多选题、填空题、评分题、日期题
- 问题必填/选填设置
- 问题描述和提示信息
- 选项自定义和排序
- 问卷主题自定义（颜色、字体）

### 🔄 逻辑跳转
- 基于选项选择的条件跳转
- 支持跳转到指定问题
- 支持显示/隐藏问题
- 多条件组合逻辑

### 🔒 安全与隐私
- 匿名回答支持
- 防止重复填写（基于用户ID、邮箱、IP地址+设备ID）
- 需要登录选项
- JWT用户认证

### 📊 统计分析
- 实时数据统计
- 多种图表展示（柱状图、饼图、折线图）
- 评分题统计（平均分、最高分、最低分）
- 回答趋势分析
- 回答详情查看

### 📤 数据导出
- 支持JSON格式导出
- 支持CSV格式导出
- 完整的回答数据
- 元数据包含（提交时间、完成时间等）

### ⚙️ 问卷设置
- 过期时间设置
- 最大回答数量限制
- 收集邮箱选项
- 完成后跳转链接
- 草稿/发布/关闭状态管理

## 技术栈

### 后端
- **Node.js** - 运行环境
- **Express.js** - Web框架
- **MongoDB** - 数据库
- **Mongoose** - MongoDB ODM
- **JWT** - 用户认证
- **bcryptjs** - 密码加密
- **express-validator** - 数据验证

### 前端
- **React 18** - 前端框架
- **Vite** - 构建工具
- **Ant Design** - UI组件库
- **React Router** - 路由管理
- **Axios** - HTTP客户端
- **ECharts** - 图表库
- **Day.js** - 日期处理
- **UUID** - 唯一ID生成

## 项目结构

```
43006/
├── backend/                 # 后端代码
│   ├── config/             # 配置文件
│   │   └── database.js     # 数据库连接配置
│   ├── controllers/        # 控制器
│   │   ├── authController.js    # 用户认证控制器
│   │   ├── surveyController.js  # 问卷管理控制器
│   │   └── responseController.js # 回答管理控制器
│   ├── middleware/         # 中间件
│   │   └── auth.js         # 认证中间件
│   ├── models/             # 数据模型
│   │   ├── User.js         # 用户模型
│   │   ├── Survey.js       # 问卷模型
│   │   └── Response.js     # 回答模型
│   ├── routes/             # 路由
│   │   ├── auth.js         # 认证路由
│   │   ├── surveys.js      # 问卷路由
│   │   └── responses.js    # 回答路由
│   ├── .env                # 环境变量
│   ├── .env.example        # 环境变量示例
│   ├── package.json        # 依赖配置
│   └── server.js           # 服务器入口
├── frontend/                # 前端代码
│   ├── src/
│   │   ├── components/      # 组件
│   │   │   ├── Layout.jsx  # 布局组件
│   │   │   └── QuestionEditor.jsx # 问题编辑器
│   │   ├── contexts/        # React Context
│   │   │   └── AuthContext.jsx # 认证上下文
│   │   ├── pages/           # 页面
│   │   │   ├── Dashboard.jsx    # 仪表板
│   │   │   ├── Login.jsx        # 登录
│   │   │   ├── Register.jsx     # 注册
│   │   │   ├── SurveyList.jsx   # 问卷列表
│   │   │   ├── SurveyCreate.jsx # 创建问卷
│   │   │   ├── SurveyEdit.jsx   # 编辑问卷
│   │   │   ├── SurveyFill.jsx   # 填写问卷
│   │   │   ├── SurveyStats.jsx  # 统计分析
│   │   │   └── NotFound.jsx     # 404页面
│   │   ├── services/        # 服务
│   │   │   └── api.js       # API服务
│   │   ├── utils/           # 工具函数
│   │   │   └── helpers.js   # 辅助函数
│   │   ├── App.jsx          # 主应用组件
│   │   ├── main.jsx         # 入口文件
│   │   └── index.css        # 全局样式
│   ├── index.html           # HTML模板
│   ├── package.json         # 依赖配置
│   └── vite.config.js       # Vite配置
├── .gitignore               # Git忽略文件
├── LICENSE                  # 许可证
└── README.md                # 项目说明
```

## 安装与运行

### 前置要求
- Node.js >= 16.0.0
- MongoDB >= 4.4
- npm 或 yarn

### 后端安装

1. 进入后端目录：
```bash
cd backend
```

2. 安装依赖：
```bash
npm install
```

3. 配置环境变量：
```bash
# 复制示例配置
cp .env.example .env

# 编辑 .env 文件，配置你的数据库连接和JWT密钥
```

4. 确保MongoDB服务正在运行

5. 启动后端服务器：
```bash
# 开发模式（使用nodemon）
npm run dev

# 生产模式
npm start
```

后端服务器将在 http://localhost:5000 运行

### 前端安装

1. 进入前端目录：
```bash
cd frontend
```

2. 安装依赖：
```bash
npm install
```

3. 启动开发服务器：
```bash
npm run dev
```

前端应用将在 http://localhost:3000 运行

4. 构建生产版本：
```bash
npm run build
```

## API 文档

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/change-password` - 更改密码
- `POST /api/auth/refresh-token` - 刷新Token

### 问卷接口
- `POST /api/surveys` - 创建问卷
- `GET /api/surveys/my` - 获取用户问卷列表
- `GET /api/surveys/:id` - 获取问卷详情
- `PUT /api/surveys/:id` - 更新问卷
- `DELETE /api/surveys/:id` - 删除问卷
- `POST /api/surveys/:id/publish` - 发布问卷
- `POST /api/surveys/:id/close` - 关闭问卷
- `POST /api/surveys/:id/copy` - 复制问卷
- `GET /api/surveys/:id/stats` - 获取问卷统计

### 回答接口
- `POST /api/responses/:surveyId` - 提交回答
- `GET /api/responses/survey/:surveyId` - 获取问卷回答列表
- `GET /api/responses/survey/:surveyId/stats` - 获取回答统计
- `GET /api/responses/survey/:surveyId/export` - 导出回答数据
- `GET /api/responses/:id` - 获取单个回答详情

## 数据模型

### 用户模型 (User)
```javascript
{
  username: String,     // 用户名
  email: String,        // 邮箱
  password: String,     // 密码（加密）
  role: String,         // 角色（user/admin）
  createdAt: Date       // 创建时间
}
```

### 问卷模型 (Survey)
```javascript
{
  title: String,        // 问卷标题
  description: String,  // 问卷描述
  creator: ObjectId,    // 创建者ID
  questions: Array,     // 问题列表
  settings: Object,     // 问卷设置
  status: String,       // 状态（draft/published/closed）
  theme: Object,        // 主题设置
  stats: Object,        // 统计数据
  createdAt: Date,      // 创建时间
  updatedAt: Date,      // 更新时间
  publishedAt: Date     // 发布时间
}
```

### 回答模型 (Response)
```javascript
{
  surveyId: ObjectId,   // 问卷ID
  respondent: Object,   // 回答者信息
  answers: Array,       // 回答列表
  metadata: Object,     // 元数据
  isAnonymous: Boolean, // 是否匿名
  createdAt: Date       // 创建时间
}
```

## 使用说明

### 创建问卷
1. 登录系统后，点击"创建新问卷"
2. 填写问卷标题和描述
3. 在"问题设计"标签页添加问题
4. 支持的问题类型：
   - 单选题：预定义选项，单选
   - 多选题：预定义选项，多选
   - 填空题：文本输入
   - 评分题：星级评分
   - 日期题：日期选择
5. 设置问题的必填性和其他选项
6. （可选）设置逻辑跳转规则
7. 在"问卷设置"标签页配置：
   - 匿名回答
   - 防止重复填写
   - 需要登录
   - 收集邮箱
   - 过期时间
   - 最大回答数量
   - 完成后跳转链接
8. 保存为草稿或直接发布

### 填写问卷
1. 通过问卷链接访问问卷
2. 按照问题顺序填写
3. 支持逻辑跳转（根据选项跳转到指定问题）
4. 提交后显示成功页面

### 查看统计
1. 在问卷列表中点击"统计"
2. 查看数据概览（总回答数、平均完成时间等）
3. 在"数据概览"标签页查看各问题的图表分析
4. 在"回答列表"标签页查看详细的回答记录
5. 导出数据为JSON或CSV格式

## 安全特性

### 防止重复填写
系统通过多种方式防止重复填写：
1. **用户ID**：登录用户只能填写一次
2. **邮箱**：收集邮箱时，同一邮箱只能填写一次
3. **IP地址 + 设备ID**：未登录用户通过IP和设备ID识别

### 密码安全
- 使用bcryptjs进行密码哈希
- 10轮盐值加密
- 密码永不以明文存储或传输

### JWT认证
- 无状态认证机制
- Token有效期7天
- 支持Token刷新

## 开发说明

### 环境变量配置
后端需要配置以下环境变量：
```env
PORT=5000                    # 服务器端口
MONGO_URI=mongodb://localhost:27017/survey-system  # MongoDB连接
JWT_SECRET=your_secret_key   # JWT密钥（请使用强密钥）
NODE_ENV=development         # 环境模式
```

### 前端代理配置
前端在开发模式下通过Vite代理API请求到后端，配置在 `vite.config.js` 中：
```javascript
proxy: {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true
  }
}
```

### 代码规范
- 使用ES6+语法
- 组件使用函数式组件 + Hooks
- 统一的错误处理
- 适当的代码注释

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

## 联系方式

如有问题或建议，请通过以下方式联系：
- 提交GitHub Issue
- 发送邮件

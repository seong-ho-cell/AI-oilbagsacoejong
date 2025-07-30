# Vehicle Oil Recommendation System

## Overview

This is a comprehensive vehicle oil recommendation system built as a full-stack web application. The system helps users find the optimal engine oil for their vehicles by collecting information about their vehicle specifications, driving conditions, and environmental factors. It provides personalized recommendations with detailed explanations and alternative options.

The interface has been localized to Korean (한글) language to serve Korean-speaking users with intuitive, native-language experience throughout the multi-step wizard process.

## User Preferences

Preferred communication style: Simple, everyday language.
UI Language: Korean (한글) - All interface elements should be in Korean language.
Progress Reports: Korean (한글) - All progress reports and summaries should be in Korean language.

## System Architecture

The application follows a modern full-stack architecture with a clear separation between client and server components:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom automotive theme
- **State Management**: React Hook Form for form state, TanStack Query for server state
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript throughout the stack
- **API Style**: RESTful API with JSON responses
- **Validation**: Zod schemas for runtime type checking

## Key Components

### Data Layer
- **Database**: PostgreSQL with Drizzle ORM (Connected and Active)
- **Schema**: Shared TypeScript schemas between client and server
- **Storage**: DatabaseStorage implementation with PostgreSQL backend
- **Tables**: Users and vehicle recommendations with JSON fields for complex data
- **Connection**: Neon serverless PostgreSQL with environment variable configuration

### Core Features
1. **Multi-step Wizard**: Progressive data collection through vehicle info, driving conditions, and environmental factors
2. **Recommendation Engine**: Algorithm that analyzes input data to suggest optimal oil types
3. **Vehicle Database**: Comprehensive database of vehicle manufacturers and models with default oil specifications
4. **Oil Characteristics**: Detailed oil type information with performance characteristics and brand recommendations

### User Interface
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Component Library**: Extensive shadcn/ui component set including forms, dialogs, cards, and navigation
- **Form Handling**: React Hook Form with Zod validation
- **Progress Tracking**: Multi-step wizard with progress indicators
- **Results Display**: Detailed recommendation cards with alternatives and reasoning

## Data Flow

1. **User Input Collection**: Multi-step form collects vehicle information, driving patterns, and environmental factors
2. **Data Validation**: Client-side validation using Zod schemas before submission
3. **Recommendation Generation**: Server processes input through recommendation algorithm
4. **Result Presentation**: Structured recommendations with primary suggestions, alternatives, and detailed reasoning
5. **Data Persistence**: Recommendations stored for future reference (when database is connected)

## External Dependencies

### Frontend Dependencies
- **UI Components**: Radix UI primitives for accessible components
- **Forms**: React Hook Form with Hookform resolvers
- **HTTP Client**: TanStack Query for data fetching and caching
- **Styling**: Tailwind CSS with PostCSS processing
- **Icons**: Lucide React for consistent iconography

### Backend Dependencies
- **Database**: Neon serverless PostgreSQL
- **ORM**: Drizzle ORM with PostgreSQL adapter
- **Validation**: Zod for schema validation
- **Session Management**: Connect-pg-simple for PostgreSQL session storage

### Development Tools
- **TypeScript**: Full type safety across the stack
- **ESBuild**: Fast bundling for production builds
- **Vite**: Development server with hot module replacement
- **Drizzle Kit**: Database migrations and schema management

## Deployment Strategy

The application is configured for deployment with:

### Build Process
- **Frontend**: Vite builds optimized static assets to `dist/public`
- **Backend**: ESBuild bundles server code to `dist/index.js`
- **Database**: Drizzle migrations in `migrations/` directory

### Environment Configuration
- **Development**: Uses tsx for TypeScript execution with hot reload
- **Production**: Node.js execution of bundled code
- **Database**: Environment variable for DATABASE_URL connection

### Replit Integration
- Custom Vite plugins for Replit development environment
- Runtime error overlay for better debugging experience
- Cartographer plugin for enhanced development tools (development only)

The system is designed to be easily deployable to various platforms while maintaining development-friendly features in the Replit environment.

## Recent Changes

### 2025-01-30: 전체 브랜드 맞춤형 오일 추천 시스템 완성
- **독일 프리미엄 브랜드**: VW 507.00, BMW LL-04, MB 229.52 승인 규격으로 Shell Helix Ultra ECT C3, Ravenol VMP 등 최고급 디젤 오일 추천
- **한국차 브랜드**: ACEA C3, API CK-4 승인으로 SK ZIC X9 Diesel, GS칼텍스 Kixx Diesel Ultra 등 현대기아 최적화 오일 추천
- **일본차 브랜드**: ACEA C2/C3, JASO DH-2 승인으로 Idemitsu Zepro, Eneos Sustina 등 일본 기술 오일 추천, 가솔린은 0W-20 저점도 적용
- **미국차 브랜드**: API CK-4 중심으로 Mobil 1 Turbo Diesel, Shell Rotella T6 등 대형 디젤 엔진용 오일 추천
- **프랑스차 브랜드**: PSA B71 2290 승인으로 Total Quartz INEO, Elf Evolution 등 프랑스 기술 오일 추천
- 제조사별 맞춤 설명과 기술적 특성 반영한 한국어 추천 이유 제공
- 디젤 엔진 전용 5W-30 카테고리로 자동 전환 (HTHS ≥ 3.5)
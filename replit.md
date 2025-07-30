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

### 2025-01-30: 디젤 엔진 전용 오일 추천 시스템 완성
- 디젤 엔진용 5W-30 전용 카테고리 추가 (HTHS ≥ 3.5)
- Shell Helix Ultra ECT C3, Ravenol VMP, Motul X-Clean+ 등 고급 디젤 오일 추가
- 베이스 오일 등급 분류 시스템 구축 (Group I~V)
- GTL(천연가스), PAO, Ester 등 특수 베이스오일 정보 포함
- 각 브랜드별 베이스오일 등급과 첨가제 기술 상세 표시
- 디젤 DPF 시스템 보호를 위한 HTHS 점도 유지 추천 로직 적용
- 유럽 브랜드 제조사 승인 규격 완전 통합 (BMW LL, MB 229.x, VW 50x.00 등)
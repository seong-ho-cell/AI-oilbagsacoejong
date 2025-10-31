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

### 2025-01-31: 엔진 배기량 기반 오일 용량 동적 계산 시스템 구현
- **엔진 배기량 입력 필드**: 차량 정보 단계에 엔진 배기량 입력 필드 추가 (0.5L~5.0L 범위, 0.1L 단위)
- **동적 오일 용량 계산**: 엔진 배기량과 엔진 타입(가솔린/디젤)에 따라 적정 오일 용량 자동 계산
  - 1.0L 이하: 디젤 3.5L, 가솔린 3.2L
  - 1.0-1.6L: 디젤 4.2L, 가솔린 4.0L
  - 1.6-2.0L: 디젤 4.8L, 가솔린 4.5L
  - 2.0-2.5L: 디젤 5.8L, 가솔린 5.2L
  - 2.5-3.0L: 디젤 6.8L, 가솔린 6.2L
  - 3.0-4.0L: 디젤 8.5L, 가솔린 7.5L
  - 4.0L 이상: 디젤 10.0L, 가솔린 9.0L
- **디젤 엔진 추가 보정**: 디젤 엔진은 가솔린 엔진 대비 0.3-1.0L 추가 용량 계산
- **진행률 계산 업데이트**: 16개 필수 필드 (차량정보 6개 + 주행조건 4개 + 환경요인 6개) 반영
- **추천 결과 표시**: 계산된 오일 용량을 추천 결과에 정확히 표시 (예: "6.8L", "4.5L")

### 2025-01-31: 주행 시간 기준 교환주기 분석 시스템 추가
- **엔진 가동 시간 기준 분석**: 시내 주행 패턴에서 주행거리보다 정확한 시간 기준(250-300시간) 관리 시스템 구현
- **즉시 교체 권장 시스템**: 240시간 이상 시 빨간색 강조로 즉시 교체 경고, 200-240시간 주황색 경고
- **주행 데이터 검증**: 주행시간 × 평균속도 = 이론 주행거리 계산으로 데이터 일치도 자동 분석
- **공회전시간 계산**: 이론 주행거리와 실제 주행거리 차이로 추정 공회전시간 자동 산출 (신호대기, 정차, 주차 중 시동)
- **시내 주행 교환주기 강화**: 평균속도 30km/h 미만 시 표준 주기 60-70% 단축 강력 권고
- **과학적 근거 제공**: 시내 주행이 오일 수명을 단축시키는 4가지 핵심 원인 상세 설명
  - 열적 부하 증가 (80-110°C)
  - 연료 희석 (불완전 연소)
  - 슬러지 생성 가속 (카본 입자 축적)
  - 부하 회전수 증가 (동일 거리 대비 1.5-2배)
- **오일 상태 육안 점검 가이드**: 색상, 점도, 냄새 기준 제공
- **주행 패턴별 3단계 권고**: 30km/h 미만(60-70% 단축), 30-40km/h(80% 단축), 40km/h 이상(표준 준수)
- **권장 교환주기 계산식 설명**: 표준 주기 × 60-70% = 시내 주행 권장 주기 계산 방식 상세 설명 및 예시 제공
- **주행조건 입력 필드 수정**: FormField에서 register 직접 사용으로 변경하여 입력 안정성 개선

### 2025-01-30: 완전 연식 데이터베이스 구축 완성 + 미니 브랜드 추가
- **전체 모델 연식 정보 100% 완성**: 31개 제조사 215개 모델 모두 연식 정보 추가 완료
- **글로벌 제조사 확장**: 현재 31개 제조사에서 215개 차량 모델 지원
- **영국/미국 럭셔리 브랜드 완성**: 재규어(7모델), 랜드로버(7모델), 캐딜락(8모델), 링컨(5모델) 연식 정보 추가
- **포르쉐 박스터 추가**: 1996-2016년 오픈탑 스포츠카 (이후 718 박스터로 통합)
- **폭스바겐 비틀 추가**: 1938-1979년 (클래식), 1997-2019년 (뉴 비틀/더 비틀) 포함한 전체 비틀 라인업
- **미니 브랜드 추가**: BMW 그룹의 프리미엄 소형차 브랜드 미니(쿠퍼, 쿠퍼S, 컨트리맨, 클럽맨, 쿠퍼SE, 페이스맨) 추가
- **한국 브랜드 완성**: 현대(17모델), 기아(16모델), 쌍용(5모델), 제네시스(6모델) 전체 라인업 완성
- **독일 프리미엄**: BMW(20모델), 벤츠(21모델), 아우디(전 라인업), 폭스바겐(9모델), 포르쉐(6모델) 완성
- **일본 브랜드**: 토요타, 혼다, 닛산, 마쓰다, 스바루, 미쓰비시, 렉서스, 아큐라, 인피니티 전체 추가
- **유럽 브랜드**: 볼보, 재규어, 랜드로버, 르노, 푸조, 시트로엥, 알파로메오, 피아트 추가
- **미국 럭셔리**: 캐딜락, 링컨 라인업 완성
- **상용차**: 스카니아, 맨트럭, 이스즈 등 대형/중형 트럭 라인업 추가
- **전기차**: 테슬라, 아이오닉5/6, EV6/9, 타이칸 등 전기차 전용 카테고리 구분
- **완전 연식 데이터베이스**: 1970년대부터 2025년까지 차량별 상세 연식 정보 206개 모델 전체 완성 (주요 모델 50년 이상 이력)
- **동적 연식 선택**: 제조사와 모델 선택 시 해당 차량의 실제 생산 연도만 표시하는 스마트 시스템
- **브랜드별 특화 추천**: 각 제조사의 고유 승인 규격과 기술적 특성 반영한 맞춤형 오일 추천 알고리즘 완성

### 이전 업데이트: 전체 브랜드 맞춤형 오일 추천 시스템 완성
- **독일 프리미엄 브랜드**: VW 507.00, BMW LL-04, MB 229.52 승인 규격으로 Shell Helix Ultra ECT C3, Ravenol VMP 등 최고급 디젤 오일 추천
- **한국차 브랜드**: ACEA C3, API CK-4 승인으로 SK ZIC X9 Diesel, GS칼텍스 Kixx Diesel Ultra 등 현대기아 최적화 오일 추천
- **일본차 브랜드**: ACEA C2/C3, JASO DH-2 승인으로 Idemitsu Zepro, Eneos Sustina 등 일본 기술 오일 추천, 가솔린은 0W-20 저점도 적용
- **미국차 브랜드**: API CK-4 중심으로 Mobil 1 Turbo Diesel, Shell Rotella T6 등 대형 디젤 엔진용 오일 추천
- **프랑스차 브랜드**: PSA B71 2290 승인으로 Total Quartz INEO, Elf Evolution 등 프랑스 기술 오일 추천
- 제조사별 맞춤 설명과 기술적 특성 반영한 한국어 추천 이유 제공
- 디젤 엔진 전용 5W-30 카테고리로 자동 전환 (HTHS ≥ 3.5)
# Supabase 연결 가이드 (비전공자용)

커플 일정 앱은 **메모·할 일·월간 일정**을 Supabase **데이터베이스**에 저장합니다.  
한쪽이 쓴 내용이 다른 기기(또는 상대방 폰)에서도 **같이 보이게** 하려면 아래 순서를 따라 주세요.

---

## 1단계: Supabase 계정 만들기

1. 브라우저에서 [https://supabase.com](https://supabase.com) 에 접속합니다.
2. **Sign up** 으로 가입합니다. (GitHub로 가입해도 됩니다.)

---

## 2단계: 새 프로젝트 만들기

1. 로그인 후 **New project** 를 누릅니다.
2. **Organization** 을 고르거나 새로 만듭니다.
3. **Name**: 예) `couple-schedule` 처럼 기억하기 쉬운 이름.
4. **Database Password**: 자동 생성된 비밀번호를 **꼭 복사해 두세요** (나중에 DB 직접 접속할 때 필요할 수 있음).
5. **Region**: 가까운 지역(예: Northeast Asia)을 고르면 조금 더 빠를 수 있습니다.
6. **Create new project** 를 누르고 **1~2분** 정도 기다립니다.

---

## 3단계: 테이블 만들기 (SQL 실행)

1. 왼쪽 메뉴에서 **SQL Editor** 를 클릭합니다.
2. **New query** 를 누릅니다.
3. 이 프로젝트 폴더의  
   `supabase/migrations/001_couple_schedule.sql`  
   파일을 메모장으로 열어 **전체 내용을 복사**합니다.
4. Supabase SQL Editor 창에 **붙여넣기** 한 뒤 **Run** (또는 Ctrl+Enter) 을 누릅니다.
5. 아래 줄에서 오류가 나면 **무시해도 되는 경우**가 있습니다.
   - `already member of publication` 같은 메시지 → 이미 Realtime에 테이블이 등록된 것입니다. 한 번만 성공하면 됩니다.

> 예전 버전 안내: `002_couples_birthday_login.sql` 은 **더 이상 필수가 아닙니다.** (앱이 `couples` 테이블에 의존하지 않습니다.)

---

## 4단계: API 주소와 키 복사하기

1. 왼쪽 아래 **Project Settings** (톱니바퀴) → **API** (또는 상단 메뉴의 **Data API** / **API Keys**) 로 갑니다.

2. **Project URL** (앱 주소에 넣을 값)  
   - 같은 **API** 설정 화면 **위쪽**에 **`Project URL`** 이라는 항목이 있습니다.  
   - `https://xxxxxx.supabase.co` 형태의 주소입니다.  
   - 오른쪽 **복사 아이콘**을 눌러 복사합니다.  
   - → `.env.local` 의 **`NEXT_PUBLIC_SUPABASE_URL`** 에 붙여넣습니다.

3. **브라우저용 공개 키** (`.env.local` 의 `NEXT_PUBLIC_SUPABASE_ANON_KEY`)  
   Supabase 화면에 **탭이 두 가지**로 나뉘어 있습니다. **둘 중 하나만** 복사하면 됩니다.

   ### A안) 탭 이름이 **「Publishable and secret API keys」** 인 경우 (첫 번째 스크린샷)

   - **Publishable key** 라는 제목 아래, **API KEY** 칸에 긴 문자열이 있습니다 (`sb_publishable_...` 로 시작).  
   - 그 오른쪽에 있는 **작은 네모 복사 아이콘**을 눌러 **전체 키**를 복사합니다.  
   - ⚠️ 아래쪽 **Secret keys** (`sb_secret_...`) 는 **웹 앱에 넣지 마세요.** (서버 전용에 가깝습니다.)

   ### B안) 탭 이름이 **「Legacy anon, service_role API keys」** 인 경우 (두 번째 스크린샷)

   - **`anon`** 과 **`public`** 이라고 적힌 **첫 번째 줄**의 키를 씁니다. (`eyJhbGciOiJIUzI1NiIs...` 처럼 **JWT** 형태로 길게 나옵니다.)  
   - 그 줄 오른쪽의 **Copy** 버튼으로 복사합니다.  
   - ⚠️ **`service_role`** / **`secret`** 이라고 적힌 **아래 줄**은 **절대 앱에 넣지 마세요.** (RLS를 우회하는 관리자용 키입니다.)

4. 복사한 **공개 키**(A안 또는 B안 **하나**)는 아래 **5단계**에서 만드는 **`.env.local` 파일 안**에 적습니다.  
   - **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** 는 Supabase 화면에 있는 버튼 이름이 **아닙니다.**  
   - 우리가 **직접 타이핑하는 왼쪽 글자(변수 이름)** 이고, **오른쪽**에 방금 복사한 키를 붙여넣습니다.  
   - 새 대시보드의 **Publishable 키**를 넣어도 되고, 레거시 탭의 **anon 키**를 넣어도 됩니다. (둘 중 하나)

---

## 5단계: Cursor에서 `.env.local` 파일 만들고 값 넣기

**`NEXT_PUBLIC_SUPABASE_ANON_KEY` 는 Cursor UI 어디에 있는 게 아닙니다.**  
**프로젝트 폴더 안의 텍스트 파일**에 한 줄로 적는 이름입니다.

1. Cursor 왼쪽 **탐색기(Explorer)** 를 엽니다. (파일 목록이 보이는 사이드바)
2. **이 프로젝트의 맨 위 폴더**를 눕니다. (`package.json` 파일이 보이는 그 폴더 = `couple schedule` 루트)
3. 그 폴더 안에 **`.env.local`** 이라는 이름의 **새 파일**을 만듭니다.  
   - 우클릭 → **New File** → 파일 이름을 정확히 `.env.local` 로 입력 후 Enter  
   - 또는 상단 메뉴 **File → New File** 로 만든 뒤 **저장(Save)** 할 때 이름을 `.env.local` 로 지정합니다.  
   - 이미 `.env.local.example` 이 있으면 그 파일을 복사한 뒤 이름만 `.env.local` 로 바꿔도 됩니다.
4. `.env.local` 을 열면 **빈 메모장**처럼 편집할 수 있습니다. **아래 두 줄을 그대로 쓰고**, `=` **오른쪽만** Supabase에서 복사한 값으로 바꿉니다.

```env
NEXT_PUBLIC_SUPABASE_URL=여기에 Project URL 붙여넣기
NEXT_PUBLIC_SUPABASE_ANON_KEY=여기에 공개 키 붙여넣기
```

- **`NEXT_PUBLIC_SUPABASE_URL=`** 뒤에는 **띄어쓰기 없이** Project URL 전체를 붙여넣습니다.  
- **`NEXT_PUBLIC_SUPABASE_ANON_KEY=`** 뒤에는 **띄어쓰기 없이** Publishable 키 **또는** `anon` 키를 붙여넣습니다.  
- 따옴표(`"`)는 보통 **붙이지 않습니다.**
5. **Ctrl+S** (Mac은 **Cmd+S**) 로 저장합니다.

6. 개발 서버를 켜 두었다면 **한 번 껐다가** 다시 `npm run dev` 로 실행합니다.  
   (환경 변수는 시작할 때 읽습니다.)

7. 브라우저에서 앱을 열어 메모나 할 일을 추가해 보세요.  
   Supabase 대시보드 → **Table Editor** → `memos`, `tasks`, `monthly_events` 에 행이 생기면 성공입니다.

---

## 6단계: 배포할 때 (예: Vercel)

1. Vercel에 프로젝트를 연결한 뒤 **Settings → Environment Variables** 로 갑니다.
2. 같은 이름으로 두 변수를 넣습니다.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. 값은 Supabase **API** 페이지에 있는 것과 **동일**하게 넣습니다.
4. 배포를 다시 실행합니다.

### Git에 Supabase 키를 넣지 않는 이유

- `.env.local` 은 **`.gitignore`에 의해 커밋되지 않습니다.** (의도된 설정입니다.)
- 키가 Git에 올라가면 **저장소가 공개됐을 때 누구나 복사**할 수 있고, 과거 커밋에도 남아 지우기 어렵습니다.
- 배포용 값은 **Vercel → Settings → Environment Variables** 에만 넣고, 로컬 개발은 각자 PC의 `.env.local` 로 관리합니다.

### 배포 주소를 열 때 “Vercel 로그인”이 뜨는 경우

앱 코드가 아니라 **Vercel 프로젝트 보호 설정** 때문인 경우가 많습니다.

1. Vercel 대시보드에서 해당 프로젝트를 엽니다.
2. **Settings** → **Deployment Protection** (또는 **Authentication**) 으로 갑니다.
3. **Production** 배포에 대해 다음을 확인합니다.
   - **Vercel Authentication** 이 켜져 있으면, 팀에 초대되지 않은 사람은 Vercel 계정으로 로그인하라는 화면이 뜰 수 있습니다.  
     → 부부만 쓰는 공개 페이지라면 Production에 대해 **보호를 끄거나**, “로그인 없이 열 수 있게” 허용하는 옵션으로 바꿉니다.
   - **Password Protection** 만 켜져 있다면, 비밀번호만 알면 되고 Vercel 계정은 필요 없습니다.

4. 상대방에게는 **`https://프로젝트이름.vercel.app` 같은 Production URL** 을 보내고, **Preview(미리보기) 링크**가 아닌지 확인합니다. (팀 설정에 따라 Preview만 보호되는 경우도 있습니다.)

---

## 보안에 대한 짧은 설명

- 지금 예제는 **누구나 anon 키로 읽기/쓰기가 가능한** 정책(Row Level Security)을 사용합니다.  
  **URL과 함께 anon 키가 공개**되면 이론상 다른 사람도 데이터를 건드릴 수 있습니다.
- **비공개 부부용**으로 URL을 서로만 알고 쓰는 정도면 실용적이지만,  
  나중에 **Supabase Auth**(이메일 로그인 등)로 바꾸면 더 안전해질 수 있습니다.

---

## 문제가 생기면

- **앱에 노란 안내 배너**가 뜨면: `.env.local` 이 없거나, 변수 이름이 틀렸거나, 서버를 재시작하지 않은 경우가 많습니다.
- **테이블 없음** 오류: 3단계 SQL이 끝까지 실행되었는지 확인하세요.
- **Realtime** 이 안 되면: 한쪽에서만 보이고 새로고침하면 보이는 경우, SQL 마지막 `alter publication` 부분이 성공했는지 Supabase **Database → Replication** 에서 테이블이 켜져 있는지 확인해 보세요.

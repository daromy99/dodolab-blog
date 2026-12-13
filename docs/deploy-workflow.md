# Cloudflare 자동 배포 워크플로 (`deploy.yml`)

이 저장소는 Cloudflare Workers(정적 자산)로 배포합니다. `main` 에 푸시되면 검사 → 빌드 → 배포까지
자동으로 돌리려면 `.github/workflows/deploy.yml` 이 저장소에 있어야 합니다.

## 지금 상태

Pickle GitHub App 에 `workflows` 권한이 없어, 이 앱으로는 워크플로 파일이 들어 있는 커밋을 푸시할 수
없습니다. 그래서 소스 코드는 먼저 `main` 에 올렸고, 워크플로만 따로 아래 방법으로 추가합니다.
아래 YAML 전체를 그대로 붙여 넣으면 됩니다.

## 추가 방법 (권장: GitHub 웹 편집)

1. 저장소에서 **Add file → Create new file** 을 누릅니다.
2. 파일 이름에 `.github/workflows/deploy.yml` 을 입력합니다.
3. 아래 내용을 그대로 붙여 넣습니다.
4. 커밋 메시지를 `ci: Cloudflare 자동 배포 워크플로 추가` 정도로 적고 **Commit directly to the main branch** 를 고릅니다.

```yaml
name: deploy

# main 에 push 되면 검사 → 빌드 → Cloudflare Workers 배포.
# - PUBLIC_SITE_URL 이 없으면 프리뷰 모드(전체 noindex)로 빌드만 검증하고 배포는 건너뛴다.
# - Cloudflare 키와 PUBLIC_SITE_URL 이 모두 있을 때만 실제 배포한다.
on:
  push:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: deploy
  cancel-in-progress: false

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    env:
      HAS_CF_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN != '' && secrets.CLOUDFLARE_ACCOUNT_ID != '' }}
      HAS_SITE_URL: ${{ (vars.PUBLIC_SITE_URL || secrets.PUBLIC_SITE_URL) != '' }}
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - run: npm ci

      # 금지어·개인정보·frontmatter 검사 (실패하면 배포하지 않는다)
      - run: npm run check:content

      - run: npm test

      - run: npm run check

      - name: Build
        env:
          SITE_ENV: ${{ env.HAS_SITE_URL == 'true' && 'production' || 'preview' }}
          PUBLIC_SITE_URL: ${{ vars.PUBLIC_SITE_URL || secrets.PUBLIC_SITE_URL }}
          PUBLIC_CONTACT_EMAIL: ${{ vars.PUBLIC_CONTACT_EMAIL || secrets.PUBLIC_CONTACT_EMAIL }}
        run: npm run build

      - name: Deploy to Cloudflare Workers
        if: env.HAS_CF_TOKEN == 'true' && env.HAS_SITE_URL == 'true'
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: deploy

      - name: Skip deploy notice
        if: env.HAS_CF_TOKEN != 'true' || env.HAS_SITE_URL != 'true'
        run: |
          {
            echo "### 배포를 건너뛰었습니다"
            echo ""
            echo "검사와 빌드는 통과했습니다. 배포하려면 저장소 Settings → Secrets and variables → Actions 에 아래를 등록하세요."
            echo ""
            if [ "$HAS_CF_TOKEN" != "true" ]; then
              echo "- Secrets: \`CLOUDFLARE_API_TOKEN\`(Workers 편집 권한), \`CLOUDFLARE_ACCOUNT_ID\` — 미등록"
            fi
            if [ "$HAS_SITE_URL" != "true" ]; then
              echo "- Variables: \`PUBLIC_SITE_URL\` (예: https://dodolab.kr) — 미등록. 그동안은 프리뷰 모드(noindex)로 빌드만 검증합니다."
            fi
          } >> "$GITHUB_STEP_SUMMARY"
```

## 필요한 저장소 설정

Settings → Secrets and variables → Actions:

| 종류 | 이름 | 값 | 없을 때 |
| --- | --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | Cloudflare API 토큰 (권한: 계정 → Workers Scripts: Edit) | 배포 단계 건너뜀 |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID | 배포 단계 건너뜀 |
| Variable | `PUBLIC_SITE_URL` | 실제 사이트 주소 (예: `https://dodonext.com`) | 프리뷰 모드(전체 noindex)로 빌드만 |
| Variable | `PUBLIC_CONTACT_EMAIL` | 사이트에 표시할 문의 메일 | 기본값 사용 |

세 값을 다 넣기 전에도 워크플로는 검사·빌드까지만 돌고 배포는 건너뛰므로, 먼저 추가해 두고 나중에
키를 채워도 됩니다.

## 다른 방법

- **Pickle GitHub App 에 `workflows` 권한 추가**: GitHub 설정에서 Pickle 앱 권한을 올린 뒤
  `git push` 하면 워크플로까지 같이 올라갑니다.
- **로컬에서 직접 배포**: `npx wrangler login` 후 `npm run deploy` (워크플로 없이도 배포됩니다).

# 프런트야구 배포 안내

[다른 세션에 전달할 문구](#새-세션에-붙여넣기) · [배포 실행 기록](https://github.com/kkhkkh20-bit/front-office/actions/workflows/deploy.yml) · [실서버 버전](https://fronttime.kkhkkh-20.workers.dev/release.json)

## 새 세션에 붙여넣기

> 프런트야구 저장소의 최신 `DEPLOY.md`를 먼저 읽어 줘. 검수와 테스트는 로컬에서만 하고 GitHub Actions는 기존 **배포**와 실서버 반영 확인에만 써 줘. 내가 배포를 요청한 경우에만 최신 `origin/main`을 포함한 검수본을 `main`에 한 번 반영해 줘. 해당 커밋의 `push` 실행에서 **Cloudflare 배포**와 **반영 확인**이 모두 성공하고, 실서버 `commit`이 배포 SHA 앞 12자리와 일치하는지 확인해 줘. 로컬 Wrangler 로그인이나 토큰 요청은 필요 없어. 이미 실행 중이면 그 결과를 확인해 줘.

오래된 작업 폴더라면 [최신 안내](https://github.com/kkhkkh20-bit/front-office/blob/main/DEPLOY.md)를 열거나 아래 두 줄을 실행합니다. 작업 중인 파일은 바뀌지 않습니다.

```bash
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
git show origin/main:DEPLOY.md
```

## 배포 경로

**로컬 검수 → GitHub `kkhkkh20-bit/front-office`의 `main` → GitHub Actions의 `배포` → Cloudflare Workers `fronttime` → 실서버 버전 확인**

- [배포 워크플로](.github/workflows/deploy.yml)가 GitHub의 실행 환경에서 Node.js 22로 `npx --yes wrangler@4 deploy`를 실행합니다. [Wrangler 설정](wrangler.jsonc)에 따라 [사이트 빌드](tools/build-site.cjs)가 `site/`와 `release.json`을 생성합니다.
- `CLOUDFLARE_API_TOKEN`과 `CLOUDFLARE_ACCOUNT_ID`는 GitHub 저장소에 등록된 비밀 값입니다. 채팅이나 코드에 값을 넣지 않습니다. 로컬에서는 GitHub에 푸시할 권한이 필요합니다.
- 검수용 Actions, 자동 리뷰, 테스트 분할 실행은 GitHub에서 켜지 않습니다. 필요한 검사는 로컬에서 실행합니다. [GitHub 약관](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#actions)은 프로젝트 배포를 용도에 포함하며, [과도한 사용](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#9-excessive-service-use)은 제한될 수 있습니다.
- 여러 세션의 수정은 작업 브랜치에 모으고, 배포 담당자가 최종 검수한 버전만 한 번 올립니다. 문서만 공유하고 배포할 필요가 없을 때는 현재 저장소에서 문서 전용 커밋에 `[skip ci]`를 붙여 배포 실행을 생략할 수 있습니다. 실제 배포 커밋에는 붙이지 않습니다.

## 배포 담당 세션의 절차

### 1. 배포할 변경 확인

작업자는 자기 브랜치에서 변경 파일만 커밋합니다. 작업 브랜치만 푸시하면 이 배포는 시작되지 않습니다. 배포 담당자는 저장소 루트에서 아래 명령으로 브랜치와 변경 목록을 확인합니다.

```bash
git status --short --branch
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
git log --oneline origin/main..HEAD
git diff --stat origin/main...HEAD
git show origin/main:.github/workflows/deploy.yml
```

다른 세션의 미완료 작업이 섞이면 멈추고 폴더와 브랜치를 확인합니다. `origin/main`이 앞서 있으면 본인 브랜치에 `git merge --no-edit origin/main`으로 합치고 변경 범위를 다시 확인합니다. 강제 푸시나 리베이스는 하지 않습니다.

모자 비율 수정 때는 작업 브랜치 `codex-cap-proportion-1215`에 최신 `origin/main`을 합쳐 검수했습니다. 이어서 깨끗한 `work` 브랜치에서 `git merge --ff-only codex-cap-proportion-1215`로 같은 커밋을 가져와 배포 파일을 대조했습니다. 이미 검수한 브랜치에서 직접 배포할 때는 이 중간 단계가 필요 없습니다.

이미 변경이 `main`에 들어갔다면 3단계에서 해당 푸시의 실행을 확인합니다. 작업 커밋을 병합한 경우에는 병합 커밋이 배포 대상입니다. 문서 전용 커밋이 마지막이면 실서버가 직전 배포 버전인 것이 정상입니다.

코드 변경은 [검수 기준](AGENTS.md)에 따라 두 빌드, 정적 점검, 시작 세계와 난수 비교, 관련 규칙 검사를 로컬에서 진행합니다. 화면 변경은 PC와 휴대폰 크기로 확인합니다. 생성된 `index.html`, `dist/engine.js`, `site/`는 커밋하지 않습니다.

### 2. 요청받은 배포 한 번만 실행

**아래 명령은 운영 서버를 바꿉니다.** 배포 담당자가 변경 목록과 검수 결과를 확인한 뒤에만 실행합니다. 현재 브랜치 이름은 `work`나 작업 브랜치여도 됩니다.

```bash
(
  set -eu
  test -z "$(git status --porcelain)" || { echo '커밋하지 않은 변경이 있습니다'; exit 1; }
  git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
  git merge-base --is-ancestor origin/main HEAD || { echo '최신 main을 먼저 합치세요'; exit 1; }
  test "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" || { echo '이미 main에 반영됐습니다'; exit 0; }
  git diff --check origin/main HEAD
  git rev-parse HEAD
  git push origin HEAD:refs/heads/main
)
```

출력한 전체 SHA를 기록합니다. 최신 `main`이 포함되지 않아 중단되거나 푸시가 `non-fast-forward`로 거절되면 1단계부터 새 변경을 확인합니다. 같은 커밋을 다시 푸시해도 새 실행은 생기지 않습니다.

### 3. 정확한 커밋의 성공 확인

[Actions → 배포](https://github.com/kkhkkh20-bit/front-office/actions/workflows/deploy.yml)에서 해당 커밋의 실행을 엽니다. **Cloudflare 배포**와 **반영 확인 (release.json commit)** 두 단계의 성공과 최종 로그의 `기대` 및 `지금` 값이 일치하는지 확인합니다. 비교 대상은 배포 커밋의 앞 12자리입니다. `release.json`의 `build`는 별도 값입니다.

Codex에서는 GitHub 연결로 아래 순서대로 읽습니다. 세 호출 모두 `repo_full_name`은 `kkhkkh20-bit/front-office`입니다.

1. `github_fetch_commit_workflow_runs`에 `commit_sha` 전체와 `event="push"`를 전달합니다. 기본 이벤트는 `pull_request`이므로 생략하면 실행을 놓칠 수 있습니다.
2. 이름이 `배포`인 실행의 `id`를 `run_id`로 넘겨 `github_fetch_workflow_run_jobs`를 조회합니다.
3. 해당 작업의 `id`를 `job_id`로 넘겨 `github_fetch_workflow_job_logs`에서 최종 `기대 … / 지금 …` 줄을 확인합니다. 로컬에서 `workers.dev`에 접근할 수 없어도 이 로그로 확인할 수 있습니다.

[모자 비율 배포 사례](https://github.com/kkhkkh20-bit/front-office/actions/runs/49513517062)에서 두 단계가 성공했고 `기대 080f9bb21a1e / 지금 080f9bb21a1e`가 기록됐습니다. [다른 배포 사례](https://github.com/kkhkkh20-bit/front-office/actions/runs/49671472804)처럼 처음에 이전 버전이 보일 수도 있습니다. 워크플로가 15초 간격으로 최대 20번 확인하므로 진행 중에는 기다립니다.

## 막힐 때

| 상황 | 대응 |
|---|---|
| 로컬 Wrangler 인증 오류, Cloudflare 접근 차단 | GitHub의 배포 기록부터 확인합니다. 저장소 비밀 값을 로컬로 옮기지 않습니다. |
| GitHub 푸시 권한 오류 | 저장소 연결과 해당 계정의 쓰기 권한을 확인합니다. Cloudflare 토큰으로 해결할 수 없습니다. |
| 실행이 보이지 않음 | 원격 `main`의 실제 SHA, 이벤트, 작업 브랜치 여부, 커밋의 [실행 생략 표시](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs)를 확인합니다. 문서만 공유할 때 쓴 `[skip ci]`가 배포할 커밋에 남으면 자동 배포도 생략됩니다. |
| 배포 단계 실패 | 실패한 단계의 오류부터 확인합니다. GitHub 실행 환경에서 인증 오류가 났을 때만 저장소 관리자가 비밀 값 등록과 대상 Worker 권한을 확인합니다. |
| 버전 확인 실패, 실행 취소 또는 후속 배포 | 최신 `origin/main`과 성공한 실행의 SHA를 확인합니다. 새 버전이 기존 변경을 포함하는지 `git merge-base --is-ancestor`로 확인하고 실제 반영 버전을 보고합니다. 과거 실행을 재실행하면 새 변경을 덮을 수 있습니다. |

배포 요청이 유효하고 실행이 누락됐거나 실패 원인을 해결했다면, 먼저 최신 `main`이 승인된 배포 대상과 같은지 확인합니다. 진행 중인 실행과 성공한 실행이 모두 없을 때만 **Actions → 배포 → Run workflow → main**으로 한 번 실행할 수 있습니다. 이때 조회 이벤트는 `workflow_dispatch`입니다. 계정에 별도 사용 제한이 표시되면 해당 안내를 먼저 따릅니다.

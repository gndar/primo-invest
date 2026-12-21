set -eu
BRANCHE=$(git rev-parse --abbrev-ref HEAD)
COMMIT=$(git rev-parse HEAD)
git fetch --quiet origin "$BRANCHE"
if [ "$COMMIT" != "$(git rev-parse "origin/$BRANCHE")" ]; then
  echo "La branche $BRANCHE doit être poussée telle quelle avant de régénérer les captures." >&2
  exit 1
fi
PR=$(gh pr list --head "$BRANCHE" --state open --json number -q '.[0].number')
if [ -n "$PR" ]; then
  EVENEMENT=pull_request
  gh pr edit "$PR" --remove-label captures >/dev/null 2>&1 || true
  gh pr edit "$PR" --add-label captures >/dev/null
else
  EVENEMENT=workflow_dispatch
  gh workflow run captures.yml --ref "$BRANCHE"
fi
ID=""
while [ -z "$ID" ]; do
  sleep 3
  ID=$(gh run list --workflow captures.yml --commit "$COMMIT" --event "$EVENEMENT" --limit 1 --json databaseId -q '.[0].databaseId')
done
gh run watch "$ID" --exit-status
rm -rf e2e/__screenshots__
gh run download "$ID" --name captures --dir e2e/__screenshots__
git status --short e2e/__screenshots__

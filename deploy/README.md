# Deploying

Every push to `master` builds both images and pushes them to ECR tagged with the commit SHA. Production runs whatever `TAG` that `prod.env` names, and the Deploy workflow is the only thing that changes it.

## Deploying a build

Run the Deploy workflow from the Actions tab, optionally giving a tag. Without a tag, it deploys the most recently built image. The run waits for approval on the `production` environment, then commits the tag to `prod.env` and deploys it.

Pushing a change to `prod.env` directly, such as a revert to roll back, deploys that tag after the same approval.

## One-time setup

### AWS

Create the ECR repositories `inertia-backend` and `inertia-web` with immutable tags, and add the GitHub OIDC provider `token.actions.githubusercontent.com` with audience `sts.amazonaws.com`.

Create a role with ECR push and pull permissions on both repositories and this trust policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<account-id>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": [
            "repo:tomjw64/inertia:ref:refs/heads/master",
            "repo:tomjw64/inertia:environment:production"
          ]
        }
      }
    }
  ]
}
```

### Server

Generate a dedicated deploy key and install it with `lightsail-setup`:

```sh
ssh-keygen -t ed25519 -N '' -f inertia-deploy
```

The `proxy` network that `twill-site-proxy` creates must exist on the server.

### GitHub

Create a `production` environment with yourself as a required reviewer, then add:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `AWS_ROLE_ARN` | ARN of the role above |
| Variable | `AWS_REGION` | Region of the ECR repositories |
| Variable | `DEPLOY_HOST` | Server hostname or IP |
| Variable | `DEPLOY_KNOWN_HOSTS` | Output of `ssh-keyscan <host>` |
| Secret | `DEPLOY_SSH_KEY` | Contents of `inertia-deploy` |

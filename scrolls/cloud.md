---
title: "The Sky Fortress"
module: "Cloud System Compliance"
published: true
---

**Quest in one line:** I worked across AWS with a security lens: writing access policies, debugging organisation guardrails, running serverless and compute, and auditing the account.

## What the module covered

- AWS, Docker, Kubernetes and Terraform, with a compliance lens

## What I built

- **IAM policies by hand:** identity and resource policies in JSON, including role assumption and an S3 bucket policy for a service user.
- **A Python 3.13 Lambda function,** deployed and verified through its execution output and CloudWatch logs.
- **A small web container:** an Alpine-based image whose web server runs as a non-root user.
- **EC2 from the command line:** launching, describing and terminating instances, and querying instance metadata with IMDSv2.

## How I tested it

- Tore down a non-default VPC in strict dependency order: internet gateway, subnets, route tables, then security groups.
- Ran Prowler to audit the account's security posture.

## What went wrong, and how I fixed it

- **An admin who could not do admin things.** An Organizations service control policy with an explicit Deny overrode my local permissions; reading the SCP explained it.
- **IAM rejected my policy.** Statement IDs only allow alphanumeric characters.
- **Prowler crashed on a small instance.** Running it from my own workstation avoided the out-of-memory crash, and kept long-lived AWS keys off cloud servers.

## From the lab

<figure><a href="../assets/scrolls/cloud-container-non-root.webp"><img src="../assets/scrolls/cloud-container-non-root.webp" alt="Terminal showing processes inside a container running as webuser" width="667" height="190" loading="lazy"></a><figcaption>Inside the container, the web server runs as an unprivileged user rather than root.</figcaption></figure>

## What I would do in production

Define IAM and network resources in Terraform, review them in pull requests, and run posture scans on a schedule.

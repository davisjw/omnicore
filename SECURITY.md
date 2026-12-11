# Security Policy

## Supported versions

This is an early-stage project. The current `main` branch is the only supported version.

## Reporting a vulnerability

If you discover a security issue, please report it privately.

- Open a [private security advisory](https://github.com/davisjw/omnicore/security/advisories/new) on GitHub, or
- Email the maintainer (see the GitHub profile for contact options).

Please include:

- A description of the issue
- Steps to reproduce
- Any relevant logs or configuration (redact secrets)
- Impact assessment if you have one

We will acknowledge the report as soon as we can and work with you on a fix before any public disclosure.

## What is in scope

The simulation console, install scripts, Docker setup, and any code that could be used to manage credentials or devices once real transports are added.

## What is out of scope

- Issues that require pointing the current simulation tree at real production devices or networks.
- Social engineering, physical attacks, or problems in third-party dependencies that are already tracked upstream.

## Secrets and credentials

Never commit real credentials, private keys, API tokens, or host-specific secrets. Use the provided `.env.example` files and keep actual values outside the repository. The default configuration leaves authentication disabled and runs entirely against local seed data.

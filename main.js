name: Build Dynamic RED EXE

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build-win:
    runs-on: windows-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Build Windows installer
        run: npm run dist:win

      - name: Upload EXE Artifact
        uses: actions/upload-artifact@v4
        with:
          name: Dynamic-RED-Windows
          path: release/*.exe
          retention-days: 30

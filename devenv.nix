{ pkgs, lib, config, inputs, ... }:

{
  # https://devenv.sh/basics/
  env.GREET = "devenv";

  # https://devenv.sh/packages/
  packages = [
    pkgs.git
    pkgs.sqlite
    pkgs.nodejs
  ];

  # https://devenv.sh/languages/
  languages.javascript.enable = true;

  # https://devenv.sh/processes/
  # processes.dev.exec = "${lib.getExe pkgs.watchexec} -n -- ls -la";

  # https://devenv.sh/services/
  # services.postgres.enable = true;

  # https://devenv.sh/scripts/
  scripts.hello.exec = ''
    echo hello from $GREET
  '';

  # https://devenv.sh/basics/
  enterShell = ''
    echo ""
    echo "🚀 =========================================="
    echo "   🌟 Next.js Development Environment Ready!"
    echo "🚀 =========================================="
    echo ""
    echo "📦 Languages & Versions:"
    echo "   • Node.js:    $(node --version)"
    echo "   • npm:        $(npm --version)"
    echo "   • TypeScript: Available via npx"
    echo ""
    echo "🛠️  Tools:"
    echo "   • Git:        $(git --version | cut -d' ' -f3)"
    echo "   • npx:        Ready to use"
    echo ""
    echo "⚛️  Next.js Stack:"
    echo "   • TypeScript  ✓"
    echo "   • ESLint      ✓"
    echo "   • Tailwind CSS ✓"
    echo "   • App Router  ✓"
    echo ""
    echo "📁 Worker Cloudflare"
    echo ""
    echo "✅ Ready to develop! 🎉"
    echo ""
  '';

  # https://devenv.sh/tasks/
  # tasks = {
  #   "myproj:setup".exec = "mytool build";
  #   "devenv:enterShell".after = [ "myproj:setup" ];
  # };

  # https://devenv.sh/tests/
  enterTest = ''
    echo "Running tests"
    git --version | grep --color=auto "${pkgs.git.version}"
  '';

  # https://devenv.sh/git-hooks/
  # git-hooks.hooks.shellcheck.enable = true;

  # See full reference at https://devenv.sh/reference/options/
}

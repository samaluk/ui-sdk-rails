# frozen_string_literal: true

require "pathname"
require "rubygems/package"
require "tmpdir"

archive = Pathname(ARGV.first).expand_path if ARGV.length == 1
abort "Usage: ruby scripts/check_package_docs.rb <package.gem|package.tgz>" unless archive&.file?

Dir.mktmpdir("ui-sdk-package-docs") do |directory|
  root = Pathname(directory)
  case archive.extname
  when ".gem"
    Gem::Package.new(archive.to_s).extract_files(directory)
    skill_directory = ".agents/skills/ui-sdk-rails"
  when ".tgz"
    abort "Unable to extract #{archive}" unless system("tar", "-xzf", archive.to_s, "-C", directory)

    root = root.join("package")
    skill_directory = "skills/ui-sdk-rails"
  else
    abort "Unsupported archive: #{archive}"
  end

  required = %W[
    README.md LICENSE NOTICE docs/llms.txt docs/agents.md docs/installation.md
    docs/core/behaviors/README.md #{skill_directory}/SKILL.md
    #{skill_directory}/references/install.md #{skill_directory}/references/compose.md
    #{skill_directory}/references/extend.md #{skill_directory}/references/verify.md
  ]
  failures = required.reject { |path| root.join(path).file? }.map { |path| "Missing #{path}" }

  documents = root.glob(["README.md", "docs/**/*.md", "docs/**/*.txt", "#{skill_directory}/**/*.md"])
  documents.each do |document|
    document.read.scan(/\]\(([^)\s]+)\)/).each do |(link)|
      path = link.split("#", 2).first
      next if path.nil? || path.empty? || path.match?(%r{\A(?:[a-z][a-z\d+.-]*:|/)}i)

      target = document.dirname.join(path).cleanpath
      relative = target.relative_path_from(root).to_s
      next if relative != ".." && !relative.start_with?("../") && target.exist?

      failures << "#{document.relative_path_from(root)} links to missing #{relative}"
    end
  end

  abort "#{archive.basename}:\n#{failures.uniq.join("\n")}" if failures.any?

  puts "#{archive.basename}: verified packaged documentation links in #{documents.length} files."
end

#!/bin/bash
###
# Creates symlinks in ~ for dotfiles and in the Pi agent directory for the
# shared configuration. See pi/README.md.
###

set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# link dotfiles
backup=~/dotfiles-backup
files="config vimrc gitconfig bashrc profile tmux.conf yarnrc zshrc zprofile"

echo "Creating $backup for backup of any existing dotfiles in ~"
mkdir -p "$backup"
echo "...done"

echo "Backing up existing files and creating symlinks in $dir:"
for file in $files; do
	source="$dir/$file"
	target="$HOME/.$file"

	if [ -L "$target" ] && [ "$(readlink "$target")" = "$source" ]; then
		echo "Already linked $target"
		continue
	fi

	if [ -L "$target" ]; then
		echo "Removing old symlink $target"
		rm "$target"
	elif [ -e "$target" ]; then
		backup_target="$backup/.$file"
		if [ -e "$backup_target" ] || [ -L "$backup_target" ]; then
			backup_target="$backup_target.$(date +%Y%m%d%H%M%S)"
		fi
		echo "Moving $target to $backup_target"
		mv "$target" "$backup_target"
	fi

	echo "Creating symlink to new $file in ~."
	ln -sfn "$source" "$target"
done
echo "...done"

# link pi resources
# Only these entries are linked. The agent directory also holds sessions, auth
# and other machine-local state, which don't belong in this repo.
pi_repo_dir="$dir/pi"
pi_target="$HOME/.pi/agent"
pi_backup="$backup/pi"

link_into_pi() {
	local source="$1"
	local target="$2"
	local relative="${target#"$HOME"/}"

	mkdir -p "$(dirname "$target")"
	if [ -e "$target" ] && [ ! -L "$target" ]; then
		echo "Moving $target to $pi_backup/$relative"
		mkdir -p "$(dirname "$pi_backup/$relative")"
		mv "$target" "$pi_backup/$relative"
	fi
	ln -sfn "$source" "$target"
	echo "Linked $target"
}

echo "Linking pi resources into $pi_target"
pi_links="AGENTS.md:$pi_repo_dir/AGENTS.md extensions/subagent:$pi_repo_dir/extensions/subagent settings.json:$pi_repo_dir/settings.json mcp.json:$pi_repo_dir/mcp.json"

for entry in $pi_links; do
	link_into_pi "${entry#*:}" "$pi_target/${entry%%:*}"
done


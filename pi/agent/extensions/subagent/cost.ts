export interface CostRow {
	agent: string;
	model: string;
	runs: number;
	turns: number;
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	cost: number;
}

export interface CostSummary {
	rows: CostRow[];
	total: {
		runs: number;
		turns: number;
		input: number;
		output: number;
		cacheRead: number;
		cacheWrite: number;
		cost: number;
	};
}

function finiteNumber(value: unknown): number {
	return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function resolveMainModel(msg: Record<string, unknown>): string {
	const model = typeof msg.model === "string" ? msg.model : "";
	const provider = typeof msg.provider === "string" ? msg.provider : "";
	if (model.includes("/")) return model;
	if (provider && model) return `${provider}/${model}`;
	return model || "unknown";
}

function getOrCreateRow(map: Map<string, CostRow>, agent: string, model: string): CostRow {
	const key = `${agent}\0${model}`;
	let row = map.get(key);
	if (!row) {
		row = {
			agent,
			model,
			runs: 0,
			turns: 0,
			input: 0,
			output: 0,
			cacheRead: 0,
			cacheWrite: 0,
			cost: 0,
		};
		map.set(key, row);
	}
	return row;
}

function collectSubagentResults(results: readonly unknown[], byAgentModel: Map<string, CostRow>): void {
	for (const rawResult of results) {
		if (!rawResult || typeof rawResult !== "object") continue;
		const r = rawResult as Record<string, unknown>;
		const usage =
			r.usage && typeof r.usage === "object" ? (r.usage as Record<string, unknown>) : undefined;

		const agent = typeof r.agent === "string" && r.agent ? r.agent : "subagent";
		const model = typeof r.model === "string" && r.model ? r.model : "unknown";
		const row = getOrCreateRow(byAgentModel, agent, model);

		row.runs += 1;
		row.turns += finiteNumber(usage?.turns);
		row.input += finiteNumber(usage?.input);
		row.output += finiteNumber(usage?.output);
		row.cacheRead += finiteNumber(usage?.cacheRead);
		row.cacheWrite += finiteNumber(usage?.cacheWrite);
		row.cost += finiteNumber(usage?.cost);

		if (Array.isArray(r.messages)) {
			for (const rawNested of r.messages) {
				if (!rawNested || typeof rawNested !== "object") continue;
				const nested = rawNested as Record<string, unknown>;
				if (nested.role === "toolResult" && nested.toolName === "subagent") {
					const nestedDetails =
						nested.details && typeof nested.details === "object"
							? (nested.details as Record<string, unknown>)
							: undefined;
					if (Array.isArray(nestedDetails?.results)) {
						collectSubagentResults(nestedDetails.results, byAgentModel);
					}
				}
			}
		}
	}
}

export function summarizeSessionCost(entries: readonly unknown[]): CostSummary {
	const byAgentModel = new Map<string, CostRow>();

	for (const rawEntry of entries) {
		if (!rawEntry || typeof rawEntry !== "object") continue;
		const entry = rawEntry as Record<string, unknown>;
		if (entry.type !== "message") continue;

		const rawMsg = entry.message;
		if (!rawMsg || typeof rawMsg !== "object") continue;
		const msg = rawMsg as Record<string, unknown>;

		if (msg.role === "assistant" && msg.usage && typeof msg.usage === "object") {
			const usage = msg.usage as Record<string, unknown>;
			const costObj =
				usage.cost && typeof usage.cost === "object" ? (usage.cost as Record<string, unknown>) : undefined;
			const row = getOrCreateRow(byAgentModel, "main", resolveMainModel(msg));
			row.turns += 1;
			row.input += finiteNumber(usage.input);
			row.output += finiteNumber(usage.output);
			row.cacheRead += finiteNumber(usage.cacheRead);
			row.cacheWrite += finiteNumber(usage.cacheWrite);
			row.cost += finiteNumber(costObj?.total);
		} else if (msg.role === "toolResult" && msg.toolName === "subagent") {
			const details =
				msg.details && typeof msg.details === "object" ? (msg.details as Record<string, unknown>) : undefined;
			const results = Array.isArray(details?.results) ? details.results : [];
			collectSubagentResults(results, byAgentModel);
		}
	}

	const rows = Array.from(byAgentModel.values()).sort((a, b) => {
		if (a.agent === "main" && b.agent !== "main") return -1;
		if (b.agent === "main" && a.agent !== "main") return 1;
		if (b.cost !== a.cost) return b.cost - a.cost;
		const agentCmp = a.agent.localeCompare(b.agent);
		if (agentCmp !== 0) return agentCmp;
		return a.model.localeCompare(b.model);
	});

	const total = rows.reduce(
		(acc, r) => {
			acc.runs += r.runs;
			acc.turns += r.turns;
			acc.input += r.input;
			acc.output += r.output;
			acc.cacheRead += r.cacheRead;
			acc.cacheWrite += r.cacheWrite;
			acc.cost += r.cost;
			return acc;
		},
		{ runs: 0, turns: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0 },
	);

	return { rows, total };
}

function formatCompactTokens(count: number): string {
	const value = finiteNumber(count);
	if (value < 1000) return Math.round(value).toString();
	if (value < 1_000_000) return `${(value / 1000).toFixed(1)}k`;
	return `${(value / 1_000_000).toFixed(1)}M`;
}

function formatCostAmount(cost: number): string {
	const value = finiteNumber(cost);
	return value === 0 ? "$0.00" : `$${value.toFixed(4)}`;
}

export function formatCostBreakdown(summary: CostSummary): string {
	if (summary.rows.length === 0) {
		return "No usage recorded in this session yet.";
	}

	const headers = ["Agent", "Model", "Turns", "In", "Out", "Cache", "Cost"];
	const tableRows = summary.rows.map((r) => [
		r.agent,
		r.model,
		r.turns.toString(),
		formatCompactTokens(r.input),
		formatCompactTokens(r.output),
		formatCompactTokens(r.cacheRead + r.cacheWrite),
		formatCostAmount(r.cost),
	]);
	const totalRow = [
		"Total",
		"",
		summary.total.turns.toString(),
		formatCompactTokens(summary.total.input),
		formatCompactTokens(summary.total.output),
		formatCompactTokens(summary.total.cacheRead + summary.total.cacheWrite),
		formatCostAmount(summary.total.cost),
	];

	const allRows = [headers, ...tableRows, totalRow];
	const widths = headers.map((_, col) => Math.max(...allRows.map((row) => row[col].length)));

	const formatLine = (row: string[]) =>
		row
			.map((cell, col) => (col <= 1 ? cell.padEnd(widths[col]) : cell.padStart(widths[col])))
			.join("  ");

	const separator = widths.map((w) => "─".repeat(w)).join("  ");

	return [
		formatLine(headers),
		separator,
		...tableRows.map(formatLine),
		separator,
		formatLine(totalRow),
	].join("\n");
}

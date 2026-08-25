import { prisma } from '../../lib/prisma.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';

interface ChatContext {
  userId: string;
  farmId: string;
}

function parseDates(text: string): { from: Date; to: Date; label: string } {
  const lower = text.toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (lower.includes('today')) {
    return { from: today, to: today, label: 'today' };
  }
  if (lower.includes('yesterday')) {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return { from: y, to: y, label: 'yesterday' };
  }
  if (lower.includes('this week') || lower.includes('past week') || lower.includes('last 7 days') || lower.includes('last week')) {
    const from = new Date(today);
    from.setDate(from.getDate() - 7);
    return { from, to: today, label: 'this week (last 7 days)' };
  }
  if (lower.includes('this month') || lower.includes('past month') || lower.includes('last 30 days')) {
    const from = new Date(today);
    from.setDate(1);
    return { from, to: today, label: 'this month' };
  }
  if (lower.includes('last month')) {
    const from = new Date(today);
    from.setMonth(from.getMonth() - 1, 1);
    const to = new Date(today);
    to.setDate(0);
    return { from, to, label: 'last month' };
  }
  if (lower.includes('this year') || lower.includes('past year') || lower.includes('last 365 days') || lower.includes('last year')) {
    const from = new Date(today.getFullYear(), 0, 1);
    return { from, to: today, label: 'this year' };
  }

  const from = new Date(today);
  from.setDate(from.getDate() - 30);
  return { from, to: today, label: 'the last 30 days' };
}

function detectIntent(text: string): string {
  const lower = text.toLowerCase();

  if (lower.match(/which field|best field|top field|field performance|field.*produce|field.*kg|which.*field/)) return 'field_comparison';
  if (lower.match(/worker.*productiv|best worker|top worker|most productive|who.*most|worker.*rank|worker.*produce/)) return 'worker_ranking';
  // Production amount questions must win over activity lookups
  if (lower.match(/total.*(kg|production|harvest|produc)|how much.*(tea|kg|harvest|produc)|how many kg|harvest.*(this|today|yesterday|week|month|year)/)) return 'total_production';
  if (lower.match(/fertilizer|spraying|weeding|pruning|planting|soil|maintenance|activity.*last|when.*(fertiliz|spray|weed|prune|plant|harvest)/)) return 'last_activity';
  if (lower.match(/expense|spent|cost|spend|how much.*farm|total.*expense|total.*cost|money.*spent/)) return 'expenses';
  if (lower.match(/attendance|attend.*rate|present|absent|how many.*present|how many.*absent|show up/)) return 'attendance';
  if (lower.match(/total.*kg|total.*production|how much.*tea|how much.*harvest|total.*harvest|total.*produce/)) return 'total_production';
  if (lower.match(/who.*check|who.*work|who.*today|today.*worker|workers.*today/)) return 'todays_workers';
  if (lower.match(/field.*last|when.*field|field.*fertiliz|field.*activit/)) return 'field_last_activity';
  if (lower.match(/payment|pay.*worker|worker.*pay|how much.*pay|total.*pay/)) return 'total_payments';
  if (lower.match(/summary|overview|dashboard|how.*farm|farm.*look|everything/)) return 'farm_summary';
  if (lower.match(/help|what can you|what do you|commands/)) return 'help';

  return 'general';
}

async function getWorkerIds(farmId: string) {
  return (await prisma.farmWorker.findMany({ where: { farmId }, select: { id: true } })).map((w) => w.id);
}

async function handleIntent(ctx: ChatContext, intent: string, text: string, dates: { from: Date; to: Date; label: string }): Promise<string> {
  const workerIds = await getWorkerIds(ctx.farmId);
  if (workerIds.length === 0 && intent !== 'help') {
    return "Your farm doesn't have any workers yet. Add workers first to get analytics.";
  }

  switch (intent) {
    case 'help':
      return `I can answer questions about your farm! Try asking:

• **Production**: "How much tea did we harvest this month?"
• **Workers**: "Who are my most productive workers?"
• **Fields**: "Which field is performing best?"
• **Attendance**: "What's our attendance rate this week?"
• **Activities**: "When did we last apply fertilizer?"
• **Expenses**: "How much did I spend on the farm this month?"
• **Payments**: "How much do I owe workers this month?"
• **Summary**: "Give me a farm overview"

I understand time periods like: today, yesterday, this week, this month, last month, this year.`;

    case 'total_production': {
      const prods = await prisma.productionRecord.findMany({
        where: { workerId: { in: workerIds }, date: { gte: dates.from, lte: dates.to } },
        select: { weightKg: true, totalPay: true, date: true, worker: { select: { name: true } } },
      });
      const totalKg = prods.reduce((s, r) => s + Number(r.weightKg), 0);
      const totalPay = prods.reduce((s, r) => s + Number(r.totalPay), 0);
      const uniqueDays = new Set(prods.map((r) => r.date.toISOString().slice(0, 10))).size;
      const avgKgPerDay = uniqueDays > 0 ? Math.round(totalKg / uniqueDays) : 0;

      if (totalKg === 0) return `No production was recorded ${dates.label}.`;

      return `📊 **Production ${dates.label}**:
• Total harvested: **${totalKg.toLocaleString()} KG**
• Total worker pay: **KSh ${totalPay.toLocaleString()}**
• Days with records: **${uniqueDays}**
• Average per day: **${avgKgPerDay} KG**`;
    }

    case 'field_comparison': {
      const fields = await prisma.farmField.findMany({ where: { farmId: ctx.farmId }, select: { id: true, name: true, areaAcres: true } });
      if (fields.length === 0) return "You haven't added any fields yet. Go to Farm Fields to add them.";

      const prods = await prisma.productionRecord.findMany({
        where: { workerId: { in: workerIds }, fieldId: { in: fields.map((f) => f.id) }, date: { gte: dates.from, lte: dates.to } },
        select: { fieldId: true, weightKg: true },
      });

      const byField = fields.map((f) => {
        const fieldProds = prods.filter((p) => p.fieldId === f.id);
        const kg = fieldProds.reduce((s, p) => s + Number(p.weightKg), 0);
        const perAcre = Number(f.areaAcres) > 0 ? Math.round(kg / Number(f.areaAcres)) : 0;
        return { name: f.name, kg, perAcre, area: Number(f.areaAcres ?? 0) };
      }).filter((f) => f.kg > 0).sort((a, b) => b.kg - a.kg);

      if (byField.length === 0) return "No production was recorded by field ${dates.label}. Record production with a field to see this.";

      const best = byField[0];
      let response = `🗺️ **Field Performance ${dates.label}**:\n\n`;
      response += `| Field | Production | Per Acre |\n|---|---|---|\n`;
      for (const f of byField) {
        response += `| ${f.name} | ${f.kg.toLocaleString()} KG | ${f.perAcre} KG/ac |\n`;
      }
      response += `\n🏆 **Best field**: ${best.name} with ${best.kg.toLocaleString()} KG`;

      return response;
    }

    case 'worker_ranking': {
      const workerNames = await prisma.farmWorker.findMany({
        where: { farmId: ctx.farmId }, select: { id: true, name: true },
      });
      const nameMap = new Map(workerNames.map((w) => [w.id, w.name]));

      const prods = await prisma.productionRecord.findMany({
        where: { workerId: { in: workerIds }, date: { gte: dates.from, lte: dates.to } },
        select: { workerId: true, weightKg: true, totalPay: true, date: true },
      });

      const byWorker = new Map<string, { kg: number; pay: number; days: Set<string> }>();
      for (const p of prods) {
        if (!byWorker.has(p.workerId)) byWorker.set(p.workerId, { kg: 0, pay: 0, days: new Set() });
        const w = byWorker.get(p.workerId)!;
        w.kg += Number(p.weightKg);
        w.pay += Number(p.totalPay);
        w.days.add(p.date.toISOString().slice(0, 10));
      }

      const ranked = Array.from(byWorker.entries())
        .map(([id, stats]) => ({
          name: nameMap.get(id) ?? 'Unknown',
          kg: Math.round(stats.kg * 100) / 100,
          pay: Math.round(stats.pay * 100) / 100,
          days: stats.days.size,
          avg: stats.days.size > 0 ? Math.round((stats.kg / stats.days.size) * 100) / 100 : 0,
        }))
        .sort((a, b) => b.kg - a.kg)
        .slice(0, 10);

      if (ranked.length === 0) return `No production was recorded ${dates.label}.`;

      let response = `👷 **Worker Productivity ${dates.label}**:\n\n`;
      const medals = ['🥇', '🥈', '🥉'];
      ranked.forEach((w, i) => {
        const medal = medals[i] || `#${i + 1}`;
        response += `${medal} **${w.name}** — ${w.kg.toLocaleString()} KG (${w.avg} KG/day avg, ${w.days} days, KSh ${w.pay.toLocaleString()})\n`;
      });

      const total = ranked.reduce((s, w) => s + w.kg, 0);
      response += `\n📈 Total: **${total.toLocaleString()} KG** across ${ranked.length} workers`;

      return response;
    }

    case 'last_activity': {
      const lower = text.toLowerCase();
      let typeFilter: string[] = [];
      if (lower.includes('fertiliz')) typeFilter = ['FERTILIZER'];
      else if (lower.includes('spray')) typeFilter = ['SPRAYING'];
      else if (lower.includes('weed')) typeFilter = ['WEEDING'];
      else if (lower.includes('prun')) typeFilter = ['PRUNING'];
      else if (lower.includes('plant')) typeFilter = ['PLANTING'];
      else if (lower.includes('harvest')) typeFilter = ['HARVESTING'];

      const where: any = { farmId: ctx.farmId };
      if (typeFilter.length > 0) where.activityType = { in: typeFilter };

      const activity = await prisma.farmActivity.findFirst({
        where,
        include: {
          field: { select: { name: true } },
          workers: { include: { worker: { select: { name: true } } } },
        },
        orderBy: { date: 'desc' },
      });

      if (!activity) {
        if (typeFilter.length > 0) return `No ${typeFilter[0].toLowerCase().replace('_', ' ')} activities found on your farm.`;
        return "No farm activities have been recorded yet.";
      }

      const daysAgo = Math.floor((Date.now() - new Date(activity.date).getTime()) / (1000 * 60 * 60 * 24));
      let response = `🧪 **Last ${activity.activityType.replace(/_/g, ' ').toLowerCase()} activity**:\n\n`;
      response += `📅 Date: **${new Date(activity.date).toLocaleDateString()}** (${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago)\n`;
      if (activity.field) response += `🗺️ Field: **${activity.field.name}**\n`;
      if (activity.cost && Number(activity.cost) > 0) response += `💰 Cost: **KSh ${Number(activity.cost).toLocaleString()}**\n`;
      if (activity.description) response += `📝 Details: ${activity.description}\n`;
      if (activity.workers && activity.workers.length > 0) {
        response += `👷 Workers: ${activity.workers.map((w) => w.worker.name).join(', ')}\n`;
      }

      return response;
    }

    case 'expenses': {
      const activities = await prisma.farmActivity.findMany({
        where: { farmId: ctx.farmId, date: { gte: dates.from, lte: dates.to } },
        select: { cost: true, activityType: true },
      });
      const expenses = await prisma.expense.findMany({
        where: { userId: ctx.farmId, incurredOn: { gte: dates.from, lte: dates.to } },
        select: { category: true, amount: true },
      });

      const activityCosts = activities.reduce((s, a) => s + Number(a.cost ?? 0), 0);
      const expenseTotal = expenses.reduce((s, e) => s + Number(e.amount), 0);
      const total = activityCosts + expenseTotal;

      if (total === 0) return `No expenses recorded ${dates.label}.`;

      let response = `🧾 **Expenses ${dates.label}**:\n\n`;

      if (expenseTotal > 0) {
        const byCat: Record<string, number> = {};
        for (const e of expenses) {
          byCat[e.category] = (byCat[e.category] ?? 0) + Number(e.amount);
        }
        response += `**General Expenses**: KSh ${expenseTotal.toLocaleString()}\n`;
        for (const [cat, amt] of Object.entries(byCat).sort((a, b) => b[1] - a[1])) {
          response += `  • ${cat}: KSh ${amt.toLocaleString()}\n`;
        }
      }

      if (activityCosts > 0) {
        const byType: Record<string, number> = {};
        for (const a of activities) {
          if (Number(a.cost ?? 0) > 0) {
            byType[a.activityType] = (byType[a.activityType] ?? 0) + Number(a.cost);
          }
        }
        response += `\n**Farm Activities**: KSh ${activityCosts.toLocaleString()}\n`;
        for (const [type, amt] of Object.entries(byType).sort((a, b) => b[1] - a[1])) {
          response += `  • ${type.replace(/_/g, ' ').toLowerCase()}: KSh ${Math.round(amt).toLocaleString()}\n`;
        }
      }

      response += `\n💰 **Total**: KSh ${total.toLocaleString()}`;
      return response;
    }

    case 'attendance': {
      const att = await prisma.attendance.findMany({
        where: { workerId: { in: workerIds }, date: { gte: dates.from, lte: dates.to } },
        select: { status: true, date: true, worker: { select: { name: true } } },
      });

      if (att.length === 0) return `No attendance recorded ${dates.label}.`;

      const totalSlots = att.length;
      const present = att.filter((a) => a.status === 'PRESENT').length;
      const halfDay = att.filter((a) => a.status === 'HALF_DAY').length;
      const absent = att.filter((a) => a.status === 'ABSENT').length;
      const rate = totalSlots > 0 ? Math.round(((present + halfDay) / totalSlots) * 100) : 0;

      return `📋 **Attendance ${dates.label}**:
• Rate: **${rate}%**
• Present: **${present}** check-ins
• Half day: **${halfDay}**
• Absent: **${absent}**
• Total records: **${totalSlots}**`;
    }

    case 'todays_workers': {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const att = await prisma.attendance.findMany({
        where: { workerId: { in: workerIds }, date: { gte: today } },
        include: { worker: { select: { name: true } } },
      });

      const prods = await prisma.productionRecord.findMany({
        where: { workerId: { in: workerIds }, date: { gte: today } },
        include: { worker: { select: { name: true } } },
      });

      const presentWorkers = att.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').map((a) => a.worker.name);
      const absentWorkers = att.filter((a) => a.status === 'ABSENT').map((a) => a.worker.name);
      const producers = prods.map((p) => `${p.worker.name} (${p.weightKg} KG)`);

      let response = `👷 **Today's Activity**:\n\n`;
      if (presentWorkers.length > 0) response += `✅ Present (${presentWorkers.length}): ${presentWorkers.join(', ')}\n`;
      if (absentWorkers.length > 0) response += `❌ Absent (${absentWorkers.length}): ${absentWorkers.join(', ')}\n`;
      if (producers.length > 0) response += `🍵 Production: ${producers.join(', ')}\n`;
      if (att.length === 0 && prods.length === 0) response += "No attendance or production recorded today.";

      return response;
    }

    case 'total_payments': {
      const prods = await prisma.productionRecord.findMany({
        where: { workerId: { in: workerIds }, date: { gte: dates.from, lte: dates.to } },
        select: { totalPay: true, workerId: true },
      });
      const totalPay = prods.reduce((s, p) => s + Number(p.totalPay), 0);

      const approvals = await prisma.paymentApproval.findMany({
        where: { worker: { farmId: ctx.farmId }, createdAt: { gte: dates.from, lte: dates.to } },
        select: { amount: true, status: true },
      });
      const pendingPay = approvals.filter((a) => a.status === 'PENDING').reduce((s, a) => s + Number(a.amount), 0);

      let response = `💰 **Payments ${dates.label}**:\n\n`;
      response += `• Total earned by workers: **KSh ${Math.round(totalPay).toLocaleString()}**\n`;
      if (pendingPay > 0) response += `• Pending approvals: **KSh ${pendingPay.toLocaleString()}**\n`;
      response += `• Based on ${prods.length} production records`;

      return response;
    }

    case 'field_last_activity': {
      const lower = text.toLowerCase();
      const fields = await prisma.farmField.findMany({ where: { farmId: ctx.farmId }, select: { id: true, name: true } });

      let targetField = fields.find((f) => lower.includes(f.name.toLowerCase()));
      if (!targetField && fields.length > 0) targetField = fields[0];

      if (!targetField) return "No fields found. Add fields to your farm first.";

      const activity = await prisma.farmActivity.findFirst({
        where: { farmId: ctx.farmId, fieldId: targetField.id },
        include: { field: { select: { name: true } } },
        orderBy: { date: 'desc' },
      });

      if (!activity) return `No activities recorded for **${targetField.name}** yet.`;

      const daysAgo = Math.floor((Date.now() - new Date(activity.date).getTime()) / (1000 * 60 * 60 * 24));
      return `🗺️ **${targetField.name}** — Last activity:
• Type: **${activity.activityType.replace(/_/g, ' ').toLowerCase()}**
• Date: **${new Date(activity.date).toLocaleDateString()}** (${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago)
${activity.cost && Number(activity.cost) > 0 ? `• Cost: KSh ${Number(activity.cost).toLocaleString()}` : ''}`;
    }

    case 'farm_summary': {
      const [farm, workerCount, fieldCount, todayProds, todayAtt] = await Promise.all([
        prisma.farm.findUnique({ where: { id: ctx.farmId } }),
        prisma.farmWorker.count({ where: { farmId: ctx.farmId, status: 'ACTIVE' } }),
        prisma.farmField.count({ where: { farmId: ctx.farmId } }),
        prisma.productionRecord.findMany({
          where: { workerId: { in: workerIds }, date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
          select: { weightKg: true, totalPay: true },
        }),
        prisma.attendance.findMany({
          where: { workerId: { in: workerIds }, date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
          select: { status: true },
        }),
      ]);

      const todayKg = todayProds.reduce((s, p) => s + Number(p.weightKg), 0);
      const todayPay = todayProds.reduce((s, p) => s + Number(p.totalPay), 0);
      const presentToday = todayAtt.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').length;

      let response = `🌿 **${farm?.name ?? 'Your Farm'}** Summary:\n\n`;
      response += `📍 Location: ${farm?.location ?? 'Not set'}\n`;
      response += `📐 Size: ${farm?.sizeAcres ? `${farm.sizeAcres} acres` : 'Not set'}\n`;
      response += `🍵 Variety: ${farm?.teaVariety ?? 'Not set'}\n\n`;
      response += `👷 Workers: **${workerCount}** active\n`;
      response += `🗺️ Fields: **${fieldCount}**\n\n`;
      response += `**Today**:\n`;
      response += `• Harvested: **${todayKg.toLocaleString()} KG**\n`;
      response += `• Worker pay: **KSh ${todayPay.toLocaleString()}**\n`;
      response += `• Present: **${presentToday}** workers\n`;

      return response;
    }

    default:
      return `I'm not sure what you're asking. Try something like:

• "How much tea did we harvest this month?"
• "Who are my best workers?"
• "Which field is performing best?"
• "When did we last apply fertilizer?"
• "How much have I spent?"
• "What's our attendance rate?"
• "Give me a farm summary"

Type **help** for all available questions.`;
  }
}

export async function chat(userId: string, farmId: string, message: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) return { response: "You don't have access to this farm." };

  const intent = detectIntent(message);
  const dates = parseDates(message);
  const response = await handleIntent({ userId, farmId }, intent, message, dates);

  return {
    response,
    intent,
    period: dates.label,
  };
}

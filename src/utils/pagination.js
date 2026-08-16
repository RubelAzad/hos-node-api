const getPagination = (query, defaultLimit = 20, maxLimit = 100) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const getPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit) || 0;
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

const buildFilterFromQuery = (query, options = {}) => {
  const filter = {};
  const { searchable = [], exact = [], range = [], boolean = [] } = options;

  if (query.search && searchable.length) {
    const regex = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = searchable.map((f) => ({ [f]: regex }));
  }

  exact.forEach((f) => {
    if (query[f] !== undefined && query[f] !== '') filter[f] = query[f];
  });

  boolean.forEach((f) => {
    if (query[f] !== undefined && query[f] !== '') filter[f] = query[f] === 'true';
  });

  range.forEach((f) => {
    if (query[f] !== undefined && query[f] !== '') {
      const parts = String(query[f]).split(',');
      const cond = {};
      if (parts[0] && parts[0] !== '') cond.$gte = new Date(parts[0]);
      if (parts[1] && parts[1] !== '') cond.$lte = new Date(parts[1]);
      if (Object.keys(cond).length) filter[f] = cond;
    }
  });

  if (options.extra) Object.assign(filter, options.extra(filter));
  return filter;
};

module.exports = { getPagination, getPaginationMeta, buildFilterFromQuery };

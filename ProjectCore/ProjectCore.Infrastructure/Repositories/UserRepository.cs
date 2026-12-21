using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Interfaces;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.User;
using ProjectCore.Infrastructure.Persistence;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ProjectCore.Infrastructure.Repositories
{
    public sealed class UserRepository : IUserRepository
    {
        private readonly ApplicationDbContext _context;

        public UserRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<User?> GetByIdAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await _context.Users
                .Include(x => x.UserRoles)
                .FirstOrDefaultAsync(x => x.Id == userId, cancellationToken);
        }

        public async Task<User?> GetByUserNameAsync(
            UserName userName,
            CancellationToken cancellationToken)
        {
            return await _context.Users
                .Include(x => x.UserRoles)
                .FirstOrDefaultAsync(
                    x => x.UserName.Value == userName.Value,
                    cancellationToken);
        }

        public async Task<User?> GetByEmailAsync(
            Email email,
            CancellationToken cancellationToken)
        {
            return await _context.Users
                .Include(x => x.UserRoles)
                .FirstOrDefaultAsync(
                    x => x.Email.Value == email.Value,
                    cancellationToken);
        }

        public async Task AddAsync(
            User user,
            CancellationToken cancellationToken)
        {
            await _context.Users.AddAsync(user, cancellationToken);
        }

        public void Update(User user)
        {
            _context.Users.Update(user);
        }

        public void Remove(User user)
        {
            _context.Users.Remove(user);
        }

        public async Task<int> CountByRoleAsync(Guid roleId, CancellationToken cancellationToken = default)
        {
            // Users has a global filter (active only).
            return await _context.Users.CountAsync(u => u.UserRoles.Any(r => r.RoleId == roleId), cancellationToken);
        }

        public async Task<IReadOnlyDictionary<Guid, int>> CountByRolesAsync(IEnumerable<Guid> roleIds, CancellationToken cancellationToken = default)
        {
            var ids = roleIds.Distinct().ToList();
            if (ids.Count == 0) return new Dictionary<Guid, int>();
            return await _context.Users
                .SelectMany(u => u.UserRoles)
                .Where(r => ids.Contains(r.RoleId))
                .GroupBy(r => r.RoleId)
                .Select(g => new { RoleId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.RoleId, x => x.Count, cancellationToken);
        }

        public Task<User?> GetByUserNameOrEmailAsync(string userNameOrEmail, CancellationToken cancellationToken = default)
        {
            return _context.Users
                .Include(x => x.UserRoles)
                .FirstOrDefaultAsync(x => x.UserName.Value == userNameOrEmail || x.Email.Value == userNameOrEmail, cancellationToken);
        }

        public Task<bool> ExistsByEmailAsync(Email email, CancellationToken cancellationToken = default)
        {
            return _context.Users.AnyAsync(x => x.Email.Value == email.Value, cancellationToken);
        }

        public Task<bool> ExistsByUserNameAsync(UserName userName, CancellationToken cancellationToken = default)
        {
            return _context.Users.AnyAsync(x => x.UserName.Value == userName.Value, cancellationToken);
        }

        public async Task<IEnumerable<User>> GetAllAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Users
                .Include(x => x.UserRoles)
                .AsNoTracking()
                .ToListAsync(cancellationToken);
        }

        public async Task<(IEnumerable<User> Data, int TotalCount)> GetDataAsync(
     UserSearch search,
     CancellationToken cancellationToken = default)
        {
            IQueryable<User> query = _context.Users
                .Include(x => x.UserRoles)
                .AsNoTracking();

            if (!string.IsNullOrWhiteSpace(search.UserName))
            {
                var userName = SearchPattern.Contains(search.UserName);
                query = query.Where(x =>
                    EF.Functions.ILike(x.UserName.Value, userName));
            }

            if (!string.IsNullOrWhiteSpace(search.Email))
            {
                var email = SearchPattern.Contains(search.Email);
                query = query.Where(x =>
                    EF.Functions.ILike(x.Email.Value, email));
            }

            if (!string.IsNullOrWhiteSpace(search.FullName))
            {
                var fullName = SearchPattern.Contains(search.FullName);
                query = query.Where(x =>
                    x.FullName != null &&
                    EF.Functions.ILike(x.FullName.Value, fullName));
            }

            if (!string.IsNullOrWhiteSpace(search.Gender) &&
                Enum.TryParse<Gender>(search.Gender, true, out var gender))
            {
                query = query.Where(x => x.Gender == gender);
            }

            if (!string.IsNullOrWhiteSpace(search.Keyword))
            {
                var keyword = SearchPattern.Contains(search.Keyword);
                query = query.Where(x => EF.Functions.ILike(x.UserName.Value, keyword)
                                      || EF.Functions.ILike(x.Email.Value, keyword)
                                      || (x.FullName != null && EF.Functions.ILike(x.FullName.Value, keyword)));
            }

            if (search.RoleId.HasValue)
            {
                query = query.Where(x =>
                    x.UserRoles.Any(ur => ur.RoleId == search.RoleId));
            }

            query = ApplySorting(query, search);

            var totalCount = await query.CountAsync(cancellationToken);

            int skip = (search.Page - 1) * search.PageSize;

            query = query
                .Skip(skip)
                .Take(search.PageSize);

            var data = await query.ToListAsync(cancellationToken);
            return (data, totalCount);
        }


        private static IQueryable<User> ApplySorting(
    IQueryable<User> query,
    SearchBase search)
        {
            if (string.IsNullOrWhiteSpace(search.SortBy))
                return query.OrderBy(x => x.UserName.Value);

            bool desc = search.SortDescending;

            return search.SortBy switch
            {
                "UserName" =>
                    desc ? query.OrderByDescending(x => x.UserName.Value)
                         : query.OrderBy(x => x.UserName.Value),

                "Email" =>
                    desc ? query.OrderByDescending(x => x.Email.Value)
                         : query.OrderBy(x => x.Email.Value),

                "FullName" =>
                    (desc ? query.OrderByDescending(x => x.FullName!.Value)
                          : query.OrderBy(x => x.FullName!.Value)).ThenBy(x => x.Id),

                "Gender" =>
                    (desc ? query.OrderByDescending(x => x.Gender)
                          : query.OrderBy(x => x.Gender)).ThenBy(x => x.Id),

                _ => query.OrderBy(x => x.UserName.Value)
            };
        }

    }

}

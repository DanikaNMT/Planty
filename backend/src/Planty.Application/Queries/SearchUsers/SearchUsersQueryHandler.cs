namespace Planty.Application.Queries.SearchUsers;

using MediatR;
using Planty.Contracts.Shares;
using Planty.Domain.Repositories;

public class SearchUsersQueryHandler : IRequestHandler<SearchUsersQuery, IEnumerable<UserSearchResult>>
{
    private readonly IUserRepository _userRepository;

    public SearchUsersQueryHandler(IUserRepository userRepository)
    {
        _userRepository = userRepository;
    }

    public async Task<IEnumerable<UserSearchResult>> Handle(SearchUsersQuery request, CancellationToken cancellationToken)
    {
        // Only a complete email address finds someone. Partial searches would let anyone with an
        // account list everybody else's name and email address.
        var user = await _userRepository.GetByEmailAsync(request.SearchTerm, cancellationToken);
        return user == null ? [] : [new UserSearchResult(user.Id, user.UserName, user.Email)];
    }
}

using MediatR;

namespace ProjectCore.Application.Abstractions.Messaging;

/// <summary>Non-generic marker enabling pipeline behaviors to target queries specifically.</summary>
public interface IBaseQuery;

/// <summary>Read-only query returning a response payload.</summary>
public interface IQuery<out TResponse> : IRequest<TResponse>, IBaseQuery;
